"""Stage-1 hard filters. Pure, so the 10k check does not need Postgres."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class FilterJob:
    job_id: str
    is_active: bool
    age_days: int
    country_code: str
    company: str
    work_mode: str
    salary_monthly: int | None
    sponsor_confidence: str


@dataclass(frozen=True, slots=True)
class FilterPrefs:
    target_countries: tuple[str, ...]
    avoid_companies: tuple[str, ...]
    work_modes: tuple[str, ...]
    salary_floor_monthly: int | None
    requires_sponsorship: bool


def hard_filter(job: FilterJob, prefs: FilterPrefs) -> tuple[bool, tuple[str, ...]]:
    reasons: list[str] = []
    if not job.is_active:
        reasons.append("Job is not active")
    if job.age_days > 30:
        reasons.append("Older than 30 days")
    if job.country_code not in prefs.target_countries:
        reasons.append("Country is outside targets")
    avoided = {name.lower() for name in prefs.avoid_companies}
    if job.company.lower() in avoided:
        reasons.append("Company is on the avoid list")
    if prefs.work_modes and job.work_mode not in prefs.work_modes:
        reasons.append("Work mode does not match")
    _salary(reasons, job, prefs)
    _sponsor(reasons, job, prefs)
    return (len(reasons) == 0, tuple(reasons))


def _salary(reasons: list[str], job: FilterJob, prefs: FilterPrefs) -> None:
    floor = prefs.salary_floor_monthly
    if floor is None or job.salary_monthly is None:
        return
    if job.salary_monthly < floor * 0.85:
        reasons.append("Disclosed salary is more than 15% under the floor")


def _sponsor(reasons: list[str], job: FilterJob, prefs: FilterPrefs) -> None:
    blocked = {"explicitly_excluded", "sanctioned_employer"}
    if prefs.requires_sponsorship and job.sponsor_confidence in blocked:
        reasons.append("Sponsorship is excluded or sanctioned")


def rrf(vector_rank: int, lexical_rank: int, k: int = 60) -> float:
    """Reciprocal rank fusion for the hybrid stage."""
    return 1 / (k + vector_rank) + 1 / (k + lexical_rank)
