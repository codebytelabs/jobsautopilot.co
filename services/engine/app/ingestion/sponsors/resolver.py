"""Four-step sponsor resolution with a pg_trgm-compatible fallback."""

from __future__ import annotations

import re
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from app.ingestion.sponsors.normalizer import normalize_legal_name
from app.ingestion.sponsors.records import SponsorRecord
from app.ingestion.sponsors.trigram import similarity

MIN_SIMILARITY = 0.82
AMBIGUITY_DELTA = 0.03
TRGM_SQL = "similarity(normalized_name, %s) >= 0.82"

_EXCLUSION = re.compile(
    r"unable to sponsor|cannot sponsor|no visa sponsorship|"
    r"will not sponsor|without sponsorship|"
    r"citizens and permanent residents only",
    re.IGNORECASE,
)
_POSITIVE = re.compile(
    r"visa sponsorship available|sponsorship is available|will sponsor",
    re.IGNORECASE,
)


@dataclass(frozen=True, slots=True)
class ResolveResult:
    """Sponsor confidence for one employer query."""

    sponsor_confidence: str
    legal_name: str | None
    normalized_name: str | None
    registry_source: str | None
    external_reg_id: str | None
    method: str
    similarity: float | None


def resolve(
    employer: Mapping[str, object],
    registries: Sequence[SponsorRecord],
    aliases: Sequence[Mapping[str, object]],
) -> ResolveResult:
    """Match an employer: reg id, exact name, alias, then trigram."""
    found, method, score = _lookup(
        _country(employer),
        _employer_name(employer),
        _reg_id(employer),
        registries,
        aliases,
    )
    if method == "trgm_ambiguous":
        return _pack("unverified", None, method, score)
    return _pack(_confidence(found, employer), found, method, score)


def _lookup(
    country: str,
    normalized: str,
    reg_id: str | None,
    registries: Sequence[SponsorRecord],
    aliases: Sequence[Mapping[str, object]],
) -> tuple[SponsorRecord | None, str, float | None]:
    by_reg = _by_reg_id(country, reg_id, registries)
    if by_reg is not None:
        return by_reg, "exact_reg_id", 1.0
    by_name = _by_name(country, normalized, registries)
    if by_name is not None:
        return by_name, "exact_name", 1.0
    by_alias = _by_alias(country, normalized, registries, aliases)
    if by_alias is not None:
        return by_alias, "alias", 1.0
    return _by_trgm(country, normalized, registries)


def _confidence(found: SponsorRecord | None, employer: Mapping[str, object]) -> str:
    if found is None:
        return _unmatched(employer)
    if found.is_sanctioned:
        return "sanctioned_employer"
    if _excludes(employer):
        return "explicitly_excluded"
    if not found.is_active:
        return "historical_sponsor"
    return "verified_sponsor"


def _unmatched(employer: Mapping[str, object]) -> str:
    if _excludes(employer):
        return "explicitly_excluded"
    if _mentions(employer):
        return "jd_mentioned"
    return "unverified"


def _by_reg_id(
    country: str,
    reg_id: str | None,
    registries: Sequence[SponsorRecord],
) -> SponsorRecord | None:
    if not reg_id:
        return None
    hits = [
        rec
        for rec in registries
        if rec.country_code == country and rec.external_reg_id == reg_id
    ]
    return _prefer(hits)


def _by_name(
    country: str,
    normalized: str,
    registries: Sequence[SponsorRecord],
) -> SponsorRecord | None:
    if not normalized:
        return None
    hits = [
        rec
        for rec in registries
        if rec.country_code == country and rec.normalized_name == normalized
    ]
    return _prefer(hits)


def _by_alias(
    country: str,
    normalized: str,
    registries: Sequence[SponsorRecord],
    aliases: Sequence[Mapping[str, object]],
) -> SponsorRecord | None:
    if not normalized:
        return None
    for alias in aliases:
        if _country(alias) != country:
            continue
        if normalize_legal_name(_text(alias, "normalized_alias")) != normalized:
            continue
        found = _alias_target(country, alias, registries)
        if found is not None:
            return found
    return None


def _alias_target(
    country: str,
    alias: Mapping[str, object],
    registries: Sequence[SponsorRecord],
) -> SponsorRecord | None:
    reg_id = _text(alias, "external_reg_id")
    if reg_id:
        found = _by_reg_id(country, reg_id, registries)
        if found is not None:
            return found
    name = normalize_legal_name(_text(alias, "normalized_name"))
    if not name:
        return None
    return _by_name(country, name, registries)


def _by_trgm(
    country: str,
    normalized: str,
    registries: Sequence[SponsorRecord],
) -> tuple[SponsorRecord | None, str, float | None]:
    ranked = _ranked(country, normalized, registries)
    if not ranked:
        return None, "none", None
    if len(ranked) > 1 and ranked[0][0] - ranked[1][0] <= AMBIGUITY_DELTA:
        return None, "trgm_ambiguous", ranked[0][0]
    score, record = ranked[0]
    return record, "trgm", score


def _ranked(
    country: str,
    normalized: str,
    registries: Sequence[SponsorRecord],
) -> list[tuple[float, SponsorRecord]]:
    best: dict[str, tuple[float, SponsorRecord]] = {}
    if not normalized:
        return []
    for rec in registries:
        if rec.country_code != country:
            continue
        score = similarity(normalized, rec.normalized_name)
        if score < MIN_SIMILARITY:
            continue
        current = best.get(rec.normalized_name)
        if current is None or _rank(rec) > _rank(current[1]):
            best[rec.normalized_name] = (score, rec)
    return sorted(best.values(), key=_score_of, reverse=True)


def _score_of(item: tuple[float, SponsorRecord]) -> float:
    return item[0]


def _prefer(hits: Sequence[SponsorRecord]) -> SponsorRecord | None:
    if not hits:
        return None
    for rec in hits:
        if rec.is_sanctioned:
            return rec
    for rec in hits:
        if rec.is_active:
            return rec
    return hits[0]


def _rank(record: SponsorRecord) -> int:
    if record.is_sanctioned:
        return 2
    if record.is_active:
        return 1
    return 0


def _pack(
    confidence: str,
    found: SponsorRecord | None,
    method: str,
    score: float | None,
) -> ResolveResult:
    if found is None:
        return ResolveResult(confidence, None, None, None, None, method, score)
    return ResolveResult(
        confidence,
        found.legal_name,
        found.normalized_name,
        found.registry_source,
        found.external_reg_id,
        method,
        score,
    )


def _employer_name(employer: Mapping[str, object]) -> str:
    supplied = _text(employer, "normalized_name")
    return normalize_legal_name(supplied or _text(employer, "legal_name"))


def _reg_id(employer: Mapping[str, object]) -> str | None:
    cleaned = _text(employer, "external_reg_id")
    return cleaned or None


def _country(payload: Mapping[str, object]) -> str:
    return _text(payload, "country_code").upper()


def _text(payload: Mapping[str, object], key: str) -> str:
    raw = payload.get(key)
    return raw.strip() if isinstance(raw, str) else ""


def _excludes(employer: Mapping[str, object]) -> bool:
    if employer.get("sponsorship_explicitly_excluded") is True:
        return True
    jd = employer.get("jd_text")
    return isinstance(jd, str) and _EXCLUSION.search(jd) is not None


def _mentions(employer: Mapping[str, object]) -> bool:
    if employer.get("sponsorship_mentioned_positive") is True:
        return True
    jd = employer.get("jd_text")
    return isinstance(jd, str) and _POSITIVE.search(jd) is not None
