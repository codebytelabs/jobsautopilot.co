"""Legal-name normalizer for sponsor registry joins."""

from __future__ import annotations

import re
import unicodedata

_SUFFIXES: tuple[str, ...] = (
    "pte ltd",
    "pty ltd",
    "limited",
    "gmbh",
    "llc",
    "plc",
    "ltd",
    "inc",
    "bv",
)
_FOLD = str.maketrans(
    {
        "ø": "o",
        "Ø": "O",
        "ł": "l",
        "Ł": "L",
        "đ": "d",
        "Đ": "D",
        "æ": "ae",
        "Æ": "AE",
        "œ": "oe",
        "Œ": "OE",
        "ß": "ss",
        "þ": "th",
        "Þ": "TH",
    }
)
_PUNCT = re.compile(r"[^a-z0-9\s]+")


def normalize_legal_name(name: str) -> str:
    """Strip corporate suffixes, punctuation, and accents. Idempotent."""
    folded = unicodedata.normalize("NFKD", name.translate(_FOLD))
    plain = "".join(ch for ch in folded if not unicodedata.combining(ch))
    text = plain.lower().replace("&", " ").replace(".", "")
    text = _PUNCT.sub(" ", text)
    return _strip_suffixes(" ".join(text.split()))


def _strip_suffixes(text: str) -> str:
    current = text
    changed = True
    while changed:
        changed = False
        for suffix in _SUFFIXES:
            updated = re.sub(rf"\b{re.escape(suffix)}\b", " ", current)
            updated = " ".join(updated.split())
            if updated != current:
                current = updated
                changed = True
    return current
