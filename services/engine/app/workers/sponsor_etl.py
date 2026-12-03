"""Local sponsor ETL. Reads fixture paths and returns upsert rows."""

from __future__ import annotations

import re
from collections.abc import Callable, Mapping, Sequence
from pathlib import Path

from app.ingestion.sponsors.au_foi_abf import (
    parse_au_abf_sanctioned,
    parse_au_foi,
    parse_au_s140gd,
)
from app.ingestion.sponsors.ca_esdc_ckan import parse_ca_esdc_ckan
from app.ingestion.sponsors.ie_dete import parse_ie_dete
from app.ingestion.sponsors.nl_ind import parse_nl_ind
from app.ingestion.sponsors.records import SponsorRecord, merge_sum
from app.ingestion.sponsors.uk_home_office import parse_uk_home_office
from app.ingestion.sponsors.us_uscis_dol import parse_dol_oflc_lca, parse_uscis_h1b

Parser = Callable[[bytes | str], list[SponsorRecord]]
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_PARSERS: dict[str, Parser] = {
    "uk_home_office": parse_uk_home_office,
    "us_uscis_h1b": parse_uscis_h1b,
    "us_dol_oflc_lca": parse_dol_oflc_lca,
    "nl_ind": parse_nl_ind,
    "ca_esdc_ckan": parse_ca_esdc_ckan,
    "ie_dete": parse_ie_dete,
    "au_foi": parse_au_foi,
    "au_abf_sanctioned": parse_au_abf_sanctioned,
}


def run_sponsor_etl(
    paths: Mapping[str, str],
    snapshot_date: str,
    *,
    s140gd_live_enabled: bool = False,
) -> list[dict[str, object]]:
    """Parse local registry files into idempotent upsert rows."""
    if _DATE.fullmatch(snapshot_date) is None:
        raise ValueError("snapshot_date must be YYYY-MM-DD")
    records = _load_all(paths, s140gd_live_enabled=s140gd_live_enabled)
    return [record.as_upsert(snapshot_date) for record in _dedupe(records)]


def _load_all(paths: Mapping[str, str], *, s140gd_live_enabled: bool) -> list[SponsorRecord]:
    loaded: list[SponsorRecord] = []
    for key, parser in _PARSERS.items():
        loaded.extend(_read(paths.get(key), parser))
    loaded.extend(_read_s140(paths.get("au_s140gd"), enabled=s140gd_live_enabled))
    return loaded


def _read(path: str | None, parser: Parser) -> list[SponsorRecord]:
    if not path:
        return []
    return parser(Path(path).read_bytes())


def _read_s140(path: str | None, *, enabled: bool) -> list[SponsorRecord]:
    if not path or not enabled:
        return []
    return parse_au_s140gd(Path(path).read_bytes(), live_portal_enabled=True)


def _dedupe(records: Sequence[SponsorRecord]) -> list[SponsorRecord]:
    grouped: dict[tuple[str, str, str, str], SponsorRecord] = {}
    for record in records:
        merge_sum(grouped, _key(record), record)
    return list(grouped.values())


def _key(record: SponsorRecord) -> tuple[str, str, str, str]:
    return (
        record.country_code,
        record.registry_source,
        record.normalized_name,
        record.external_reg_id or "",
    )
