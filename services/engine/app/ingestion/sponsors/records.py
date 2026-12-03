"""Sponsor registry rows shared by parsers, ETL, and the resolver."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, replace

from app.ingestion.sponsors.normalizer import normalize_legal_name


@dataclass(frozen=True, slots=True)
class SponsorRecord:
    """One official-registry sponsor row."""

    country_code: str
    registry_source: str
    legal_name: str
    normalized_name: str
    external_reg_id: str | None
    visa_routes: tuple[str, ...]
    approval_count_recent: int | None
    is_sanctioned: bool
    is_active: bool
    city_or_region: str | None = None
    noc_or_naics_codes: tuple[str, ...] = ()

    def as_upsert(self, snapshot_date: str) -> dict[str, object]:
        """Shape the row for a sponsor_registry upsert."""
        return {
            "country_code": self.country_code,
            "registry_source": self.registry_source,
            "legal_name": self.legal_name,
            "normalized_name": self.normalized_name,
            "external_reg_id": self.external_reg_id,
            "city_or_region": self.city_or_region,
            "visa_routes": list(self.visa_routes),
            "noc_or_naics_codes": list(self.noc_or_naics_codes),
            "approval_count_recent": self.approval_count_recent,
            "is_sanctioned": self.is_sanctioned,
            "is_active": self.is_active,
            "source_snapshot_date": snapshot_date,
        }


def make_record(
    *,
    country_code: str,
    registry_source: str,
    legal_name: str,
    external_reg_id: str | None,
    visa_routes: tuple[str, ...],
    approval_count_recent: int | None,
    is_sanctioned: bool,
    is_active: bool,
    city_or_region: str | None = None,
    noc_or_naics_codes: tuple[str, ...] = (),
) -> SponsorRecord:
    """Build one registry row and normalize its legal name."""
    legal = " ".join(legal_name.split())
    reg_id = external_reg_id.strip() if external_reg_id else ""
    city = city_or_region.strip() if city_or_region else ""
    return SponsorRecord(
        country_code=country_code.upper(),
        registry_source=registry_source,
        legal_name=legal,
        normalized_name=normalize_legal_name(legal),
        external_reg_id=reg_id or None,
        visa_routes=visa_routes,
        approval_count_recent=approval_count_recent,
        is_sanctioned=is_sanctioned,
        is_active=is_active,
        city_or_region=city or None,
        noc_or_naics_codes=noc_or_naics_codes,
    )


def licence_active(status: str) -> bool:
    """True when a registry status is not revoked, withdrawn, or suspended."""
    lowered = status.lower()
    blocked = ("revok", "withdraw", "suspend", "surrender")
    return not any(token in lowered for token in blocked)


def add_counts(left: int | None, right: int | None) -> int | None:
    """Sum two optional counts, preserving None only when both are absent."""
    if left is None and right is None:
        return None
    return (left or 0) + (right or 0)


def combine_records(left: SponsorRecord, right: SponsorRecord) -> SponsorRecord:
    """Merge two rows of the same entity, unioning routes and counts."""
    routes = tuple(dict.fromkeys((*left.visa_routes, *right.visa_routes)))
    codes = tuple(dict.fromkeys((*left.noc_or_naics_codes, *right.noc_or_naics_codes)))
    return replace(
        left,
        visa_routes=routes,
        noc_or_naics_codes=codes,
        approval_count_recent=add_counts(left.approval_count_recent, right.approval_count_recent),
        is_sanctioned=left.is_sanctioned or right.is_sanctioned,
        is_active=left.is_active and right.is_active,
        external_reg_id=left.external_reg_id or right.external_reg_id,
        city_or_region=left.city_or_region or right.city_or_region,
    )


def merge_sum[K](grouped: dict[K, SponsorRecord], key: K, incoming: SponsorRecord) -> None:
    """Insert a row or combine it with the row already stored under key."""
    prior = grouped.get(key)
    grouped[key] = incoming if prior is None else combine_records(prior, incoming)


def pick(row: Mapping[str, str], names: tuple[str, ...]) -> str:
    """Return the first non-empty column among lower-case header names."""
    for name in names:
        value = row.get(name, "").strip()
        if value:
            return value
    return ""
