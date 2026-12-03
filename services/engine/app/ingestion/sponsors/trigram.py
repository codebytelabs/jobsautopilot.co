"""pg_trgm similarity: Jaccard index of unique padded word trigrams."""

from __future__ import annotations

import re

_WORDS = re.compile(r"[0-9A-Za-z]+")


def trigrams(text: str) -> frozenset[str]:
    """Trigram set pg_trgm builds: two spaces before each word, one after."""
    grams: set[str] = set()
    for word in _WORDS.findall(text.lower()):
        padded = f"  {word} "
        grams.update(padded[index : index + 3] for index in range(len(padded) - 2))
    return frozenset(grams)


def similarity(left: str, right: str) -> float:
    """Return pg_trgm similarity, the Jaccard index of the two trigram sets."""
    left_grams = trigrams(left)
    right_grams = trigrams(right)
    if not left_grams or not right_grams:
        return 0.0
    shared = len(left_grams & right_grams)
    return shared / (len(left_grams) + len(right_grams) - shared)
