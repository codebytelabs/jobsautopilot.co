"""10-dimension scorer. Same inputs always return the same card."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Fact:
    status: str
    skills: tuple[str, ...]
    quantified: bool


@dataclass(frozen=True, slots=True)
class RubricInput:
    must_have_skills: tuple[str, ...]
    facts: tuple[Fact, ...]
    seniority_steps_apart: int
    requires_sponsorship: bool
    sponsor_confidence: str
    domain_overlap: float
    career_switch: bool
    work_mode_fit: bool
    salary_disclosed: bool
    salary_aligned: bool
    stack_overlap: float
    age_days: int
    language_ok: bool
    ghost_penalty: int


@dataclass(frozen=True, slots=True)
class ScoreCard:
    total: int
    grade: str
    components: dict[str, int]
    biggest_lever: str


def score_job(payload: RubricInput) -> ScoreCard:
    components = _components(payload)
    penalty = max(-20, min(0, payload.ghost_penalty))
    total = max(0, min(100, sum(components.values()) + penalty))
    return ScoreCard(total, _grade(total), components, _lever(payload))


def _components(payload: RubricInput) -> dict[str, int]:
    return {
        "skills": _skills(payload),
        "seniority": (15, 10, 5, 0)[min(3, max(0, payload.seniority_steps_apart))],
        "visa": _visa(payload),
        "domain": _domain(payload),
        "location": 10 if payload.work_mode_fit else 0,
        "evidence": _evidence(payload.facts),
        "compensation": 7 if (not payload.salary_disclosed or payload.salary_aligned) else 0,
        "stack": round(5 * _unit(payload.stack_overlap)),
        "freshness": _fresh(payload.age_days),
        "language": 5 if payload.language_ok else 0,
    }


def _skills(payload: RubricInput) -> int:
    mine = _usable_skills(payload.facts)
    if not payload.must_have_skills:
        return 20
    hits = sum(1 for skill in payload.must_have_skills if skill.lower() in mine)
    return round(20 * hits / len(payload.must_have_skills))


def _usable_skills(facts: tuple[Fact, ...]) -> set[str]:
    skills: set[str] = set()
    for fact in facts:
        if fact.status not in {"confirmed", "edited"}:
            continue
        skills.update(skill.lower() for skill in fact.skills)
    return skills


def _visa(payload: RubricInput) -> int:
    if not payload.requires_sponsorship:
        return 15
    if payload.sponsor_confidence in {"verified_sponsor", "historical_sponsor"}:
        return 15
    if payload.sponsor_confidence == "jd_mentioned":
        return 8
    if payload.sponsor_confidence == "unverified":
        return 4
    return 0


def _domain(payload: RubricInput) -> int:
    base = 10 * _unit(payload.domain_overlap)
    if not payload.career_switch:
        return round(base)
    return min(10, round(base + 4))


def _evidence(facts: tuple[Fact, ...]) -> int:
    count = sum(1 for fact in facts if fact.quantified and fact.status in {"confirmed", "edited"})
    return min(8, count * 2)


def _fresh(age_days: int) -> int:
    if age_days < 7:
        return 5
    if age_days < 14:
        return 3
    return 1


def _grade(score: int) -> str:
    if score >= 85:
        return "A"
    if score >= 70:
        return "B"
    if score >= 55:
        return "C"
    if score >= 40:
        return "D"
    return "F"


def _lever(payload: RubricInput) -> str:
    mine = _usable_skills(payload.facts)
    for skill in payload.must_have_skills:
        if skill.lower() not in mine:
            return f"Confirm {skill} in your Truth Ledger to raise this role"
    return "Confirm one more quantified achievement in your Truth Ledger"


def _unit(value: float) -> float:
    return max(0.0, min(1.0, value))
