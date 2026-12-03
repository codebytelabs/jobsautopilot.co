"""ESDC positive LMIA parser for a local CKAN JSON extract."""

from __future__ import annotations

import json
from typing import cast

from app.ingestion.sponsors.records import SponsorRecord, make_record, pick
from app.ingestion.sponsors.tabular import as_bytes, parse_int

CKAN_PACKAGE_ID = "90fed587-1364-4f33-a9ee-208181dc0b97"
_EMPLOYER = ("employer", "employer name", "business name")
_PROGRAM = ("program_stream", "program", "stream")
_NOC = ("noc_2021", "noc", "noc code", "noc_code")
_PROVINCE = ("province_territory", "province", "province/territory")
_POSITIONS = ("approved_positions", "positions", "approved lmias", "positive_lmias")


def parse_ca_esdc_ckan(data: bytes | str) -> list[SponsorRecord]:
    """Parse a local CKAN datastore JSON file. No network."""
    payload = cast(object, json.loads(as_bytes(data).decode("utf-8")))
    if not _accepts_package(payload):
        return []
    records: list[SponsorRecord] = []
    for row in _records(payload):
        parsed = _ca_row(row)
        if parsed is not None:
            records.append(parsed)
    return records


def _accepts_package(payload: object) -> bool:
    if isinstance(payload, list):
        return True
    mapping = _as_dict(payload)
    if mapping is None:
        return False
    return mapping.get("package_id", CKAN_PACKAGE_ID) == CKAN_PACKAGE_ID


def _records(payload: object) -> list[object]:
    if isinstance(payload, list):
        return [cast(object, item) for item in payload]
    mapping = _as_dict(payload)
    if mapping is None:
        return []
    result = _as_dict(mapping.get("result"))
    if result is not None:
        return _as_list(result.get("records"))
    return _as_list(mapping.get("records"))


def _ca_row(row: object) -> SponsorRecord | None:
    mapped = _row_strings(row)
    if mapped is None:
        return None
    legal = pick(mapped, _EMPLOYER)
    if not legal:
        return None
    program = pick(mapped, _PROGRAM)
    noc = pick(mapped, _NOC)
    positions = parse_int(pick(mapped, _POSITIONS))
    return make_record(
        country_code="CA",
        registry_source="CA_ESDC_LMIA",
        legal_name=legal,
        external_reg_id=None,
        visa_routes=_routes(program),
        approval_count_recent=positions,
        is_sanctioned=False,
        is_active=True,
        city_or_region=pick(mapped, _PROVINCE) or None,
        noc_or_naics_codes=(noc,) if noc else (),
    )


def _routes(program: str) -> tuple[str, ...]:
    if not program:
        return ("LMIA",)
    if "global talent" in program.lower():
        return tuple(dict.fromkeys((program, "Global Talent Stream")))
    return (program,)


def _row_strings(row: object) -> dict[str, str] | None:
    mapping = _as_dict(row)
    if mapping is None:
        return None
    rendered: dict[str, str] = {}
    for key, value in mapping.items():
        if value is not None:
            rendered[key.strip().lower()] = str(value).strip()
    return rendered


def _as_dict(value: object) -> dict[str, object] | None:
    if not isinstance(value, dict):
        return None
    mapped: dict[str, object] = {}
    for key, item in value.items():
        if isinstance(key, str):
            mapped[key] = cast(object, item)
    return mapped


def _as_list(value: object) -> list[object]:
    if not isinstance(value, list):
        return []
    return [cast(object, item) for item in value]
