"""Transparent ghost-job heuristic. Phrasing stays probabilistic."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

GhostRisk = Literal["low", "medium", "high"]
EVERGREEN = ("talent pool", "future opportunities", "always hiring")
SCAM = ("pay to apply", "telegram", "whatsapp", "commission-only")


@dataclass(frozen=True, slots=True)
class GhostInput:
    age_days: int
    repost_count: int
    aggregator_only: bool
    text: str
    specificity: float
    has_salary: bool
    has_hiring_manager: bool
    direct_ats_updated_days: int | None
    has_reply_telemetry: bool


@dataclass(frozen=True, slots=True)
class GhostResult:
    score: int
    risk: GhostRisk
    penalty: int
    reasons: tuple[str, ...]


def score_ghost(payload: GhostInput) -> GhostResult:
    points, reasons = _signals(payload)
    score = max(0, min(100, points))
    risk = _band(score)
    if risk == "high":
        reasons = ("High ghost-job risk signals", *reasons)
    return GhostResult(score=score, risk=risk, penalty=_penalty(risk), reasons=reasons)


def _signals(payload: GhostInput) -> tuple[int, tuple[str, ...]]:
    found = [
        _age(payload.age_days),
        (20, "Reposted at least twice") if payload.repost_count >= 2 else None,
        (15, "Listed away from the company ATS") if payload.aggregator_only else None,
        _phrase(payload.text, EVERGREEN, 20, "Evergreen wording"),
        (15, "Low job-description specificity") if payload.specificity < 0.35 else None,
        _phrase(payload.text, SCAM, 30, "Contact or pay pattern needs caution"),
        (-15, "Salary range is disclosed") if payload.has_salary else None,
        (-10, "Names a hiring context") if payload.has_hiring_manager else None,
        _fresh(payload.direct_ats_updated_days),
        (-10, "Anonymized reply telemetry is positive") if payload.has_reply_telemetry else None,
    ]
    kept = [item for item in found if item is not None]
    return sum(item[0] for item in kept), tuple(item[1] for item in kept)


def _age(age_days: int) -> tuple[int, str] | None:
    if age_days > 60:
        return 25, "Open more than 60 days"
    if age_days > 45:
        return 18, "Open more than 45 days"
    if age_days > 30:
        return 10, "Open more than 30 days"
    return None


def _phrase(text: str, needles: tuple[str, ...], points: int, label: str) -> tuple[int, str] | None:
    haystack = text.lower()
    if any(needle in haystack for needle in needles):
        return points, label
    return None


def _fresh(days: int | None) -> tuple[int, str] | None:
    if days is None or days >= 7:
        return None
    return -15, "Direct ATS updated within 7 days"


def _band(score: int) -> GhostRisk:
    if score >= 60:
        return "high"
    if score >= 30:
        return "medium"
    return "low"


def _penalty(risk: GhostRisk) -> int:
    if risk == "high":
        return -20
    if risk == "medium":
        return -10
    return 0
