"""Deterministic reversible PII placeholders. TS and Python share these patterns."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal, cast

PiiKind = Literal["EMAIL", "PHONE", "ADDRESS", "NRIC", "SSN", "AADHAAR"]

_EMAIL = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
_NRIC = re.compile(r"\b[STFG]\d{7}[A-Z]\b")
_SSN = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
_AADHAAR = re.compile(r"\b(?:\d{4}[ \-]\d{4}[ \-]\d{4}|\d{12})\b")
_PHONE = re.compile(
    r"(?<!\d)(?:\+\d{1,3}[\s.\-]?)?(?:\(\d{3}\)|\d{3})[\s.\-]\d{3}[\s.\-]\d{4}(?!\d)"
    r"|(?<!\d)\+\d{1,3}[\s.\-]\d{4}[\s.\-]\d{4}(?!\d)"
)
_ADDRESS = re.compile(
    r"\b\d{1,6}\s+(?:[A-Za-z0-9.'\-]+\s+){1,6}"
    r"(?:Boulevard|Avenue|Street|Court|Drive|Place|Lane|Road|Way|Blvd|Ave|St|Ct|Dr|Pl|Ln|Rd)\b",
    re.IGNORECASE,
)
_PATTERNS: tuple[tuple[PiiKind, re.Pattern[str]], ...] = (
    ("EMAIL", _EMAIL),
    ("NRIC", _NRIC),
    ("SSN", _SSN),
    ("AADHAAR", _AADHAAR),
    ("PHONE", _PHONE),
    ("ADDRESS", _ADDRESS),
)


@dataclass(frozen=True, slots=True)
class PiiReplacement:
    placeholder: str
    original: str
    kind: PiiKind


@dataclass(frozen=True, slots=True)
class PiiHit:
    kind: PiiKind
    start: int
    end: int
    value: str


@dataclass(frozen=True, slots=True)
class PiiRedaction:
    redacted: str
    replacements: tuple[PiiReplacement, ...]


def redact_pii(text: str, *, allow_contact_fields: bool = False) -> PiiRedaction:
    if allow_contact_fields:
        return PiiRedaction(text, ())
    return _apply(text)


def restore_pii(text: str, redaction: PiiRedaction) -> str:
    ordered = sorted(redaction.replacements, key=lambda item: len(item.placeholder), reverse=True)
    restored = text
    for item in ordered:
        restored = restored.replace(item.placeholder, item.original)
    return restored


def restore_json_value(value: object, redaction: PiiRedaction) -> object:
    if isinstance(value, str):
        return restore_pii(value, redaction)
    if isinstance(value, list):
        items = cast(list[object], value)
        return [restore_json_value(item, redaction) for item in items]
    if isinstance(value, dict):
        return _restore_object(cast(dict[object, object], value), redaction)
    return value


def _apply(text: str) -> PiiRedaction:
    assigned: dict[str, str] = {}
    counts: dict[PiiKind, int] = {kind: 0 for kind, _pattern in _PATTERNS}
    replacements: list[PiiReplacement] = []
    cursor = 0
    chunks: list[str] = []
    hit = _next_hit(text, cursor)
    while hit is not None and hit.end > cursor:
        chunks.append(text[cursor : hit.start])
        chunks.append(_remember(hit, assigned, counts, replacements))
        cursor = hit.end
        hit = _next_hit(text, cursor)
    chunks.append(text[cursor:])
    return PiiRedaction("".join(chunks), tuple(replacements))


def _next_hit(text: str, start: int) -> PiiHit | None:
    best: PiiHit | None = None
    for kind, pattern in _PATTERNS:
        hit = _first_hit(kind, pattern, text, start)
        if hit is None:
            continue
        if best is None or hit.start < best.start:
            best = hit
    return best


def _first_hit(kind: PiiKind, pattern: re.Pattern[str], text: str, start: int) -> PiiHit | None:
    match = pattern.search(text, start)
    if match is None:
        return None
    return PiiHit(kind, match.start(), match.end(), match.group(0))


def _remember(
    hit: PiiHit,
    assigned: dict[str, str],
    counts: dict[PiiKind, int],
    replacements: list[PiiReplacement],
) -> str:
    key = f"{hit.kind}\0{hit.value}"
    existing = assigned.get(key)
    if existing is not None:
        return existing
    nxt = counts[hit.kind] + 1
    counts[hit.kind] = nxt
    placeholder = f"<PII_{hit.kind}_{nxt}>"
    assigned[key] = placeholder
    replacements.append(PiiReplacement(placeholder, hit.value, hit.kind))
    return placeholder


def _restore_object(value: dict[object, object], redaction: PiiRedaction) -> dict[str, object]:
    restored: dict[str, object] = {}
    for key, item in value.items():
        restored[str(key)] = restore_json_value(item, redaction)
    return restored
