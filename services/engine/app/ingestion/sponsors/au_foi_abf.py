"""Australia Home Affairs FOI, ABF sanctioned, and Section 140GD parsers."""

from __future__ import annotations

import re
from collections.abc import Mapping

from app.ingestion.sponsors.records import SponsorRecord, licence_active, make_record, pick
from app.ingestion.sponsors.tabular import as_bytes, read_table_dicts

_NAMES = ("sponsor name", "organisation name", "organization name", "name", "sponsor")
_STATUS = ("status", "sanction", "class")
_DIGITS = re.compile(r"\D+")


def parse_au_foi(data: bytes | str) -> list[SponsorRecord]:
    """Parse a Home Affairs FOI standard-business-sponsor table."""
    return _au_rows(data, "AU_HOME_AFFAIRS_FOI", sanctioned=False)


def parse_au_abf_sanctioned(data: bytes | str) -> list[SponsorRecord]:
    """Parse the ABF register of sanctioned sponsors."""
    return _au_rows(data, "AU_ABF_SANCTIONED", sanctioned=True)


def parse_au_s140gd(data: bytes | str, *, live_portal_enabled: bool) -> list[SponsorRecord]:
    """Parse a local Section 140GD snapshot when the live-portal flag is on."""
    if not live_portal_enabled:
        return []
    return _au_rows(data, "AU_S140GD_LIVE", sanctioned=False)


def _au_rows(data: bytes | str, source: str, *, sanctioned: bool) -> list[SponsorRecord]:
    records: list[SponsorRecord] = []
    for row in read_table_dicts(as_bytes(data)):
        record = _au_row(row, source, sanctioned=sanctioned)
        if record is not None:
            records.append(record)
    return records


def _au_row(row: Mapping[str, str], source: str, *, sanctioned: bool) -> SponsorRecord | None:
    legal = pick(row, _NAMES)
    if not legal:
        return None
    status = pick(row, _STATUS)
    fallback = "Sanctioned sponsor" if sanctioned else "Standard Business Sponsor"
    return make_record(
        country_code="AU",
        registry_source=source,
        legal_name=legal,
        external_reg_id=_digits(pick(row, ("abn", "registration"))),
        visa_routes=(status or fallback,),
        approval_count_recent=None,
        is_sanctioned=sanctioned,
        is_active=licence_active(status),
    )


def _digits(value: str) -> str | None:
    digits = _DIGITS.sub("", value)
    return digits or None
