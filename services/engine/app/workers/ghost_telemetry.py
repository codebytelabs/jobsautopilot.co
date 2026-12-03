"""Anonymized employer reply telemetry (k-anonymous n >= 15)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Iterable


@dataclass(frozen=True, slots=True)
class GhostTelemetrySignal:
    employer_key: str
    distinct_opted_in_applicants: int
    reply_rate: float
    applied_30d_count: int
    responded_count: int


def _opted_in_user_ids(rows: Iterable[dict[str, Any]]) -> set[str]:
    users: set[str] = set()
    for row in rows:
        if not row.get("opted_in"):
            continue
        user_id = row.get("user_id")
        if isinstance(user_id, str) and user_id:
            users.add(user_id)
    return users


def aggregate(rows: Iterable[dict[str, Any]]) -> GhostTelemetrySignal | None:
    """Return a ghost signal only when at least 15 distinct opted-in applicants."""
    materialized = list(rows)
    distinct = _opted_in_user_ids(materialized)
    if len(distinct) < 15:
        return None
    employer_key = str(materialized[0].get("employer_key") or "unknown")
    responded = sum(1 for row in materialized if row.get("opted_in") and row.get("responded"))
    applied = sum(1 for row in materialized if row.get("opted_in"))
    rate = responded / applied if applied else 0.0
    return GhostTelemetrySignal(
        employer_key=employer_key,
        distinct_opted_in_applicants=len(distinct),
        reply_rate=rate,
        applied_30d_count=applied,
        responded_count=responded,
    )