"""Offline tests for visa sponsor parsers, resolution, and search."""

from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.ingestion.sponsors.au_foi_abf import (
    parse_au_abf_sanctioned,
    parse_au_foi,
    parse_au_s140gd,
)
from app.ingestion.sponsors.ca_esdc_ckan import CKAN_PACKAGE_ID, parse_ca_esdc_ckan
from app.ingestion.sponsors.ie_dete import parse_ie_dete
from app.ingestion.sponsors.nl_ind import parse_nl_ind
from app.ingestion.sponsors.normalizer import normalize_legal_name
from app.ingestion.sponsors.records import SponsorRecord, make_record
from app.ingestion.sponsors.resolver import TRGM_SQL, resolve
from app.ingestion.sponsors.sg_compass import compass_guidance
from app.ingestion.sponsors.trigram import similarity, trigrams
from app.ingestion.sponsors.uk_home_office import parse_uk_home_office
from app.ingestion.sponsors.us_uscis_dol import parse_dol_oflc_lca, parse_uscis_h1b
from app.routers.sponsors import router, search_sponsors, set_sponsor_search
from app.workers.sponsor_etl import run_sponsor_etl

FIXTURES = Path(__file__).parent / "fixtures" / "sponsors"
ENGINE = Path(__file__).resolve().parents[1]
_NAMES = (
    ("Acme Ltd", "acme"),
    ("Acme Limited", "acme"),
    ("Acme, Inc.", "acme"),
    ("Acme LLC", "acme"),
    ("Acme L.L.C.", "acme"),
    ("Acme Pte. Ltd.", "acme"),
    ("Bright B.V.", "bright"),
    ("Müller GmbH", "muller"),
    ("Widgets Pty Ltd", "widgets"),
    ("Barclays PLC", "barclays"),
    ("Harbour & Co Limited", "harbour co"),
    ("Société Générale", "societe generale"),
    ("Incognito Ltd", "incognito"),
    ("Æther Ltd", "aether"),
)


@pytest.mark.parametrize(("raw", "expected"), _NAMES)
def test_normalize_legal_name_strips_suffixes_and_is_idempotent(raw: str, expected: str) -> None:
    assert normalize_legal_name(raw) == expected
    assert normalize_legal_name(expected) == expected


def test_uk_csv_groups_routes() -> None:
    records = parse_uk_home_office((FIXTURES / "uk_home_office.csv").read_bytes())
    harbour = _by_legal(records, "Harbour & Co Limited")
    assert harbour.country_code == "GB"
    assert harbour.registry_source == "UK_HOME_OFFICE"
    assert harbour.normalized_name == "harbour co"
    assert harbour.city_or_region == "London"
    assert set(harbour.visa_routes) == {
        "Skilled Worker",
        "Global Business Mobility: Senior or Specialist Worker",
    }
    assert harbour.is_sanctioned is False
    pine = _by_legal(records, "Pinecone Analytics Ltd")
    assert pine.normalized_name == "pinecone analytics"
    assert len(records) == 2


def test_us_h1b_csv_sums_approvals() -> None:
    records = parse_uscis_h1b((FIXTURES / "us_uscis_h1b.csv").read_bytes())
    globex = _by_legal(records, "Globex Corporation Inc")
    assert globex.registry_source == "US_USCIS_H1B"
    assert globex.approval_count_recent == 15
    assert globex.external_reg_id == "12-3456789"
    assert globex.noc_or_naics_codes == ("541511",)
    initech = _by_legal(records, "Initech LLC")
    assert initech.normalized_name == "initech"
    assert initech.approval_count_recent == 0


def test_dol_xlsx_counts_certified_positions() -> None:
    payload = _xlsx(
        [
            ["Employer Name", "Case Status", "Total Worker Positions", "NAICS Code", "Visa Class"],
            ["Acme Robotics Inc", "Certified", "3", "541511", "H-1B"],
            ["Acme Robotics Inc", "Certified", "2", "541511", "H-1B"],
            ["Beta Denial LLC", "Denied", "9", "541513", "H-1B"],
        ]
    )
    records = parse_dol_oflc_lca(payload)
    assert len(records) == 1
    acme = records[0]
    assert acme.registry_source == "US_DOL_OFLC_LCA"
    assert acme.normalized_name == "acme robotics"
    assert acme.approval_count_recent == 5
    assert acme.noc_or_naics_codes == ("541511",)


def test_nl_ind_extracts_eight_digit_kvk() -> None:
    records = parse_nl_ind((FIXTURES / "nl_ind.html").read_bytes())
    canal = _by_legal(records, "Canal House Software B.V.")
    assert canal.external_reg_id == "12345678"
    assert canal.registry_source == "NL_IND_KVK"
    assert canal.is_active is True
    dike = _by_legal(records, "Dike Analytics B.V.")
    assert dike.external_reg_id == "87654321"
    assert dike.is_active is False


def test_ca_ckan_json_reads_local_package() -> None:
    assert CKAN_PACKAGE_ID == "90fed587-1364-4f33-a9ee-208181dc0b97"
    records = parse_ca_esdc_ckan((FIXTURES / "ca_esdc_ckan.json").read_bytes())
    maple = _by_legal(records, "Maple Vector Inc")
    assert maple.registry_source == "CA_ESDC_LMIA"
    assert maple.approval_count_recent == 4
    assert maple.noc_or_naics_codes == ("21232",)
    assert "Global Talent Stream" in maple.visa_routes
    assert maple.normalized_name == "maple vector"
    assert parse_ca_esdc_ckan(b'{"package_id":"other","result":{"records":[]}}') == []


def test_ie_dete_csv_and_xlsx() -> None:
    records = parse_ie_dete((FIXTURES / "ie_dete.csv").read_bytes())
    shamrock = _by_legal(records, "Shamrock Robotics Limited")
    assert shamrock.registry_source == "IE_DETE_PERMITS"
    assert shamrock.approval_count_recent == 15
    assert set(shamrock.visa_routes) == {"Critical Skills", "General"}
    xlsx_rows = parse_ie_dete(
        _xlsx(
            [
                ["Company Name", "Permit Type", "Permits Issued"],
                ["Riverbank Games Ltd", "Critical Skills", "2"],
            ]
        )
    )
    assert xlsx_rows[0].normalized_name == "riverbank games"
    assert xlsx_rows[0].approval_count_recent == 2


def test_au_foi_table_and_abf_sanctioned_confidence() -> None:
    foi = parse_au_foi((FIXTURES / "au_foi.html").read_bytes())
    outback = _by_legal(foi, "Outback Digital Pty Ltd")
    assert outback.registry_source == "AU_HOME_AFFAIRS_FOI"
    assert outback.is_sanctioned is False
    assert outback.external_reg_id == "51824753556"
    abf = parse_au_abf_sanctioned((FIXTURES / "au_abf_sanctioned.html").read_bytes())
    dust = abf[0]
    assert dust.is_sanctioned is True
    assert dust.registry_source == "AU_ABF_SANCTIONED"
    result = resolve(
        {
            "country_code": "AU",
            "legal_name": dust.legal_name,
            "jd_text": "We are unable to sponsor visas.",
        },
        abf,
        [],
    )
    assert result.sponsor_confidence == "sanctioned_employer"


def test_au_s140gd_live_flag_is_off_by_default() -> None:
    payload = (FIXTURES / "au_foi.html").read_bytes()
    assert parse_au_s140gd(payload, live_portal_enabled=False) == []
    live = parse_au_s140gd(payload, live_portal_enabled=True)
    assert live[0].registry_source == "AU_S140GD_LIVE"
    assert live[0].is_sanctioned is False


def test_sg_compass_is_guidance_only() -> None:
    guide = compass_guidance()
    note = guide["fcf_note"]
    assert guide["registry_available"] is False
    assert guide["sponsors"] == []
    assert guide["points_required"] == 40
    assert guide["manual_copy_kit_only"] is True
    assert isinstance(note, str)
    assert "14" in note
    assert "22500" in note
    assert "manual copy kit only" in note
    summary = guide["summary"]
    assert isinstance(summary, str)
    assert "40-point" in summary


def test_nl_kvk_exact_match_beats_fuzzy_name() -> None:
    decoy = _sponsor("NL", "NL_IND_KVK", "Canal House Software B.V.", reg_id="88888888")
    correct = _sponsor("NL", "NL_IND_KVK", "Canal House Softwar B.V.", reg_id="12345678")
    query = "canal house softwarex"
    decoy_score = similarity(query, decoy.normalized_name)
    correct_score = similarity(query, correct.normalized_name)
    assert decoy_score > correct_score
    assert decoy_score >= 0.82
    result = resolve(
        {
            "country_code": "NL",
            "legal_name": "Canal House Softwarex",
            "external_reg_id": "12345678",
        },
        [decoy, correct],
        [],
    )
    assert result.method == "exact_reg_id"
    assert result.external_reg_id == "12345678"
    assert result.legal_name == "Canal House Softwar B.V."
    assert result.sponsor_confidence == "verified_sponsor"


def test_ambiguous_trigram_within_0_03_is_unverified() -> None:
    left = _sponsor("US", "US_USCIS_H1B", "Maplewood Precision Engneering")
    right = _sponsor("US", "US_USCIS_H1B", "Maplewood Precison Engineering")
    query = "maplewood precision engineering"
    gap = abs(similarity(query, left.normalized_name) - similarity(query, right.normalized_name))
    assert gap <= 0.03
    result = resolve(
        {"country_code": "US", "legal_name": "Maplewood Precision Engineering"},
        [left, right],
        [],
    )
    assert result.sponsor_confidence == "unverified"
    assert result.method == "trgm_ambiguous"
    assert result.legal_name is None


def test_alias_table_matches_before_trigram() -> None:
    record = _sponsor("GB", "UK_HOME_OFFICE", "Northwind Traders Limited")
    result = resolve(
        {"country_code": "GB", "legal_name": "Northwind"},
        [record],
        [
            {
                "country_code": "GB",
                "normalized_alias": "northwind",
                "normalized_name": "northwind traders",
            }
        ],
    )
    assert result.method == "alias"
    assert result.sponsor_confidence == "verified_sponsor"
    assert result.legal_name == "Northwind Traders Limited"


def test_exact_name_does_not_cross_country() -> None:
    record = _sponsor("GB", "UK_HOME_OFFICE", "Onlyhere Analytics Limited")
    result = resolve(
        {"country_code": "US", "legal_name": "Onlyhere Analytics Limited"},
        [record],
        [],
    )
    assert result.sponsor_confidence == "unverified"


def test_inactive_registry_row_is_historical_sponsor() -> None:
    records = parse_nl_ind((FIXTURES / "nl_ind.html").read_bytes())
    result = resolve({"country_code": "NL", "legal_name": "Dike Analytics B.V."}, records, [])
    assert result.method == "exact_name"
    assert result.sponsor_confidence == "historical_sponsor"


def test_jd_exclusion_and_positive_mention() -> None:
    records = parse_uk_home_office((FIXTURES / "uk_home_office.csv").read_bytes())
    excluded = resolve(
        {
            "country_code": "GB",
            "legal_name": "Harbour & Co Limited",
            "jd_text": "We are unable to sponsor work visas.",
        },
        records,
        [],
    )
    mentioned = resolve(
        {
            "country_code": "GB",
            "legal_name": "Unknown Workshop",
            "sponsorship_mentioned_positive": True,
        },
        records,
        [],
    )
    assert excluded.sponsor_confidence == "explicitly_excluded"
    assert mentioned.sponsor_confidence == "jd_mentioned"


def test_trigram_similarity_matches_pg_trgm_definition() -> None:
    assert trigrams("cat") == frozenset({"  c", " ca", "cat", "at "})
    assert trigrams("a cat") == frozenset({"  a", " a ", "  c", " ca", "cat", "at "})
    assert similarity("cat", "cats") == 0.5
    assert similarity("", "") == 0.0
    assert similarity("aaaa", "aaa") == 1.0
    assert similarity("smith-jones", "smith jones") == 1.0
    assert TRGM_SQL == "similarity(normalized_name, %s) >= 0.82"


def test_golden_alias_fixture_accuracy_is_at_least_95_percent() -> None:
    registries, cases = _golden()
    correct = sum(1 for case in cases if _golden_hit(registries, case))
    accuracy = correct / len(cases)
    detail = f"golden alias accuracy {accuracy:.2%} ({correct}/{len(cases)})"
    print(detail)
    assert len(cases) == 50, detail
    assert accuracy >= 0.95, detail


def test_search_endpoint_calls_injected_fn() -> None:
    seen: dict[str, object] = {}

    def search(q: str, country: str | None) -> list[dict[str, object]]:
        seen["q"] = q
        seen["country"] = country
        return [{"legal_name": "Harbour Co", "country_code": country or ""}]

    set_sponsor_search(search)
    app = FastAPI()
    app.include_router(router)
    try:
        with TestClient(app) as client:
            response = client.get(
                "/internal/sponsors/search",
                params={"q": "harbour", "country": "GB"},
            )
    finally:
        set_sponsor_search(None)
    assert response.status_code == 200
    body = response.json()
    assert body["q"] == "harbour"
    assert body["country"] == "GB"
    assert body["results"] == [{"legal_name": "Harbour Co", "country_code": "GB"}]
    assert seen == {"q": "harbour", "country": "GB"}


def test_search_without_injection_returns_empty() -> None:
    set_sponsor_search(None)
    assert search_sponsors(q="acme", country="GB") == {
        "q": "acme",
        "country": "GB",
        "results": [],
    }


def test_etl_orchestrates_local_paths(tmp_path: Path) -> None:
    dol = tmp_path / "dol.xlsx"
    dol.write_bytes(
        _xlsx(
            [
                ["Employer Name", "Case Status", "Total Worker Positions"],
                ["Acme Robotics Inc", "Certified", "3"],
                ["Acme Robotics Inc", "Certified", "2"],
                ["Beta Denial LLC", "Denied", "9"],
            ]
        )
    )
    rows = run_sponsor_etl(_etl_paths(dol), "2026-12-03")
    assert rows == run_sponsor_etl(_etl_paths(dol), "2026-12-03")
    assert rows[0]["source_snapshot_date"] == "2026-12-03"
    sources = {str(row["registry_source"]) for row in rows}
    assert "US_DOL_OFLC_LCA" in sources
    assert "NL_IND_KVK" in sources
    assert "CA_ESDC_LMIA" in sources
    sanctioned = [row for row in rows if row["registry_source"] == "AU_ABF_SANCTIONED"]
    assert sanctioned[0]["is_sanctioned"] is True
    kvk = [row for row in rows if row["external_reg_id"] == "12345678"]
    assert kvk[0]["country_code"] == "NL"
    closed = run_sponsor_etl({"au_s140gd": str(FIXTURES / "au_foi.html")}, "2026-12-03")
    assert closed == []


def test_etl_rejects_bad_snapshot_date() -> None:
    with pytest.raises(ValueError, match="YYYY-MM-DD"):
        run_sponsor_etl({}, "12/03/2026")


def test_header_only_csv_returns_no_sponsors() -> None:
    assert parse_uk_home_office(b"Organisation Name,Route\n") == []


def test_main_py_mounts_sponsor_router() -> None:
    text = (ENGINE / "app" / "main.py").read_text(encoding="utf-8")
    assert "include_router(sponsors_router)" in text


def test_sponsor_modules_stay_offline() -> None:
    root = ENGINE / "app" / "ingestion" / "sponsors"
    for path in root.glob("*.py"):
        text = path.read_text(encoding="utf-8")
        for token in ("urlopen", "httpx", "requests", "socket."):
            assert token not in text, f"{path.name} contains {token}"


def _sponsor(
    country: str,
    source: str,
    legal: str,
    *,
    reg_id: str | None = None,
) -> SponsorRecord:
    return make_record(
        country_code=country,
        registry_source=source,
        legal_name=legal,
        external_reg_id=reg_id,
        visa_routes=(),
        approval_count_recent=None,
        is_sanctioned=False,
        is_active=True,
    )


def _by_legal(records: list[SponsorRecord], legal: str) -> SponsorRecord:
    normalized = normalize_legal_name(legal)
    matches = [rec for rec in records if rec.normalized_name == normalized]
    assert len(matches) == 1, legal
    return matches[0]


def _golden() -> tuple[list[SponsorRecord], list[dict[str, str]]]:
    payload = json.loads((FIXTURES / "golden_aliases.json").read_text(encoding="utf-8"))
    registries = [
        _sponsor(row["country_code"], row["registry_source"], row["legal_name"])
        for row in payload["registries"]
    ]
    cases = [dict(row) for row in payload["cases"]]
    return registries, cases


def _golden_hit(registries: list[SponsorRecord], case: dict[str, str]) -> bool:
    result = resolve(
        {"country_code": case["country_code"], "legal_name": case["legal_name"]},
        registries,
        [],
    )
    return (
        result.sponsor_confidence == case["expected_confidence"]
        and result.legal_name == case["expected_legal_name"]
        and result.method == case["expected_method"]
    )


def _etl_paths(dol: Path) -> dict[str, str]:
    return {
        "uk_home_office": str(FIXTURES / "uk_home_office.csv"),
        "us_uscis_h1b": str(FIXTURES / "us_uscis_h1b.csv"),
        "us_dol_oflc_lca": str(dol),
        "nl_ind": str(FIXTURES / "nl_ind.html"),
        "ca_esdc_ckan": str(FIXTURES / "ca_esdc_ckan.json"),
        "ie_dete": str(FIXTURES / "ie_dete.csv"),
        "au_foi": str(FIXTURES / "au_foi.html"),
        "au_abf_sanctioned": str(FIXTURES / "au_abf_sanctioned.html"),
    }


def _xlsx(rows: list[list[str]]) -> bytes:
    sheet = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f"<sheetData>{_sheet_rows(rows)}</sheetData></worksheet>"
    )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("xl/worksheets/sheet1.xml", sheet)
    return buffer.getvalue()


def _sheet_rows(rows: list[list[str]]) -> str:
    body: list[str] = []
    for r_index, row in enumerate(rows, start=1):
        cells = [
            _inline_cell(_col_name(c_index), r_index, value) for c_index, value in enumerate(row)
        ]
        body.append(f'<row r="{r_index}">{"".join(cells)}</row>')
    return "".join(body)


def _inline_cell(column: str, row_index: int, value: str) -> str:
    text = escape(value)
    return f'<c r="{column}{row_index}" t="inlineStr"><is><t>{text}</t></is></c>'


def _col_name(index: int) -> str:
    name = ""
    number = index + 1
    while number:
        number, rem = divmod(number - 1, 26)
        name = chr(65 + rem) + name
    return name
