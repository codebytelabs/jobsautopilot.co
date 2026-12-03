"""UK Home Office Register of Licensed Sponsors parser."""

from __future__ import annotations

from collections.abc import Mapping

from app.ingestion.sponsors.records import (
    SponsorRecord,
    licence_active,
    make_record,
    merge_sum,
    pick,
)
from app.ingestion.sponsors.tabular import as_bytes, read_table_dicts

_NAMES = ("organisation name", "organization name", "sponsor name")
_ROUTES = ("route", "visa route")
_RATINGS = ("type & rating", "type and rating", "rating")
_CITIES = ("town/city", "city", "town")


def parse_uk_home_office(data: bytes | str) -> list[SponsorRecord]:
    """Parse a Home Office licensed-sponsor CSV extract."""
    grouped: dict[str, SponsorRecord] = {}
    for row in read_table_dicts(as_bytes(data)):
        _add_uk(grouped, row)
    return list(grouped.values())


def _add_uk(grouped: dict[str, SponsorRecord], row: Mapping[str, str]) -> None:
    legal = pick(row, _NAMES)
    if not legal:
        return
    route = pick(row, _ROUTES)
    record = make_record(
        country_code="GB",
        registry_source="UK_HOME_OFFICE",
        legal_name=legal,
        external_reg_id=None,
        visa_routes=(route,) if route else (),
        approval_count_recent=None,
        is_sanctioned=False,
        is_active=licence_active(pick(row, _RATINGS)),
        city_or_region=pick(row, _CITIES) or None,
    )
    merge_sum(grouped, record.normalized_name, record)
