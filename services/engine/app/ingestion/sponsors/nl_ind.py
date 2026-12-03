"""IND recognised-sponsor parser. KvK numbers land in external_reg_id."""

from __future__ import annotations

import re
from collections.abc import Mapping

from app.ingestion.sponsors.records import SponsorRecord, licence_active, make_record, pick
from app.ingestion.sponsors.tabular import as_bytes, read_table_dicts

_NAMES = ("organisation", "organization", "sponsor", "naam", "name", "company")
_KVK = ("kvk number", "kvk-nummer", "kvk nummer", "kvk", "registration")
_KVK_RE = re.compile(r"(?<!\d)(\d{8})(?!\d)")


def parse_nl_ind(data: bytes | str) -> list[SponsorRecord]:
    """Parse an IND recognised-sponsor HTML table or CSV."""
    records: list[SponsorRecord] = []
    for row in read_table_dicts(as_bytes(data)):
        record = _nl_row(row)
        if record is not None:
            records.append(record)
    return records


def _nl_row(row: Mapping[str, str]) -> SponsorRecord | None:
    legal = pick(row, _NAMES)
    kvk = _row_kvk(row)
    if not legal or kvk is None:
        return None
    status = pick(row, ("status", "state"))
    return make_record(
        country_code="NL",
        registry_source="NL_IND_KVK",
        legal_name=legal,
        external_reg_id=kvk,
        visa_routes=("Highly Skilled Migrant",),
        approval_count_recent=None,
        is_sanctioned=False,
        is_active=licence_active(status),
        city_or_region=pick(row, ("city", "plaats")) or None,
    )


def _row_kvk(row: Mapping[str, str]) -> str | None:
    found = _kvk(pick(row, _KVK))
    if found:
        return found
    for value in row.values():
        found = _kvk(value)
        if found:
            return found
    return None


def _kvk(value: str) -> str | None:
    match = _KVK_RE.search(value)
    return match.group(1) if match else None
