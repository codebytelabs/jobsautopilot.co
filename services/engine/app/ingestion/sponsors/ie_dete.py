"""DETE employment-permits parser for CSV and xlsx company extracts."""

from __future__ import annotations

from collections.abc import Mapping

from app.ingestion.sponsors.records import SponsorRecord, make_record, merge_sum, pick
from app.ingestion.sponsors.tabular import as_bytes, parse_int, read_table_dicts

_NAMES = ("company name", "employer", "employer name", "company")
_PERMITS = ("permit type", "permit", "type")
_COUNTS = ("permits issued", "permits", "count", "issued")


def parse_ie_dete(data: bytes | str) -> list[SponsorRecord]:
    """Parse a DETE permits-issued CSV or xlsx extract."""
    grouped: dict[str, SponsorRecord] = {}
    for row in read_table_dicts(as_bytes(data)):
        record = _ie_row(row)
        if record is not None:
            merge_sum(grouped, record.normalized_name, record)
    return list(grouped.values())


def _ie_row(row: Mapping[str, str]) -> SponsorRecord | None:
    legal = pick(row, _NAMES)
    if not legal:
        return None
    permit = pick(row, _PERMITS) or "Employment Permit"
    count = parse_int(pick(row, _COUNTS))
    return make_record(
        country_code="IE",
        registry_source="IE_DETE_PERMITS",
        legal_name=legal,
        external_reg_id=None,
        visa_routes=(permit,),
        approval_count_recent=1 if count is None else count,
        is_sanctioned=False,
        is_active=True,
    )
