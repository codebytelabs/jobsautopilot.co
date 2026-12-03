"""USCIS H-1B Employer Data Hub CSV and DOL OFLC LCA workbook parsers."""

from __future__ import annotations

from collections.abc import Mapping

from app.ingestion.sponsors.records import SponsorRecord, make_record, merge_sum, pick
from app.ingestion.sponsors.tabular import as_bytes, parse_int, read_table_dicts, sum_fields

_EMPLOYER = ("employer", "employer name", "employer_name")
_H1B_APPROVALS = (
    "initial approval",
    "initial approvals",
    "continuing approval",
    "continuing approvals",
)
_POSITIONS = ("total worker positions", "positions", "nbr_workers", "total_positions")
_STATUS = ("case status", "case_status", "status")


def parse_uscis_h1b(data: bytes | str) -> list[SponsorRecord]:
    """Parse a USCIS H-1B Employer Data Hub CSV extract."""
    grouped: dict[str, SponsorRecord] = {}
    for row in read_table_dicts(as_bytes(data)):
        _add_h1b(grouped, row)
    return list(grouped.values())


def parse_dol_oflc_lca(data: bytes | str) -> list[SponsorRecord]:
    """Parse a DOL OFLC LCA CSV or xlsx extract. Certified rows only."""
    grouped: dict[str, SponsorRecord] = {}
    for row in read_table_dicts(as_bytes(data)):
        record = _dol_row(row)
        if record is not None:
            merge_sum(grouped, record.normalized_name, record)
    return list(grouped.values())


def _add_h1b(grouped: dict[str, SponsorRecord], row: Mapping[str, str]) -> None:
    legal = pick(row, _EMPLOYER)
    if not legal:
        return
    naics = pick(row, ("naics", "naics code"))
    place = _place(pick(row, ("city",)), pick(row, ("state",)))
    record = make_record(
        country_code="US",
        registry_source="US_USCIS_H1B",
        legal_name=legal,
        external_reg_id=pick(row, ("tax id", "fein")) or None,
        visa_routes=("H-1B",),
        approval_count_recent=sum_fields(dict(row), _H1B_APPROVALS),
        is_sanctioned=False,
        is_active=True,
        city_or_region=place,
        noc_or_naics_codes=(naics,) if naics else (),
    )
    merge_sum(grouped, record.normalized_name, record)


def _dol_row(row: Mapping[str, str]) -> SponsorRecord | None:
    legal = pick(row, _EMPLOYER)
    if not legal or pick(row, _STATUS).lower() != "certified":
        return None
    positions = parse_int(pick(row, _POSITIONS))
    naics = pick(row, ("naics code", "naics", "naics_code"))
    visa = pick(row, ("visa class", "visa_class")) or "H-1B"
    return make_record(
        country_code="US",
        registry_source="US_DOL_OFLC_LCA",
        legal_name=legal,
        external_reg_id=None,
        visa_routes=(visa,),
        approval_count_recent=1 if positions is None else positions,
        is_sanctioned=False,
        is_active=True,
        city_or_region=pick(row, ("employer city", "city")) or None,
        noc_or_naics_codes=(naics,) if naics else (),
    )


def _place(city: str, state: str) -> str | None:
    joined = ", ".join(part for part in (city, state) if part)
    return joined or None
