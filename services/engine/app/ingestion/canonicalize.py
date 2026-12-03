"""SHA-256 canonical job key. Must match packages/core/src/jobs/text.ts."""

from __future__ import annotations

import hashlib
import re
import unicodedata

_TOKEN = re.compile(r"[^a-z0-9]+")


def normalize_token(value: str) -> str:
    """Fold accents and punctuation the same way the TypeScript helper does."""
    folded = unicodedata.normalize("NFKD", value)
    stripped = "".join(char for char in folded if not unicodedata.combining(char))
    return _TOKEN.sub(" ", stripped.lower()).strip()


def canonical_material(company: str, title: str, country_code: str, city_or_remote: str) -> str:
    parts = (company, title, country_code, city_or_remote)
    return "|".join(normalize_token(part) for part in parts)


def canonical_key(company: str, title: str, country_code: str, city_or_remote: str) -> str:
    material = canonical_material(company, title, country_code, city_or_remote)
    return hashlib.sha256(material.encode()).hexdigest()
