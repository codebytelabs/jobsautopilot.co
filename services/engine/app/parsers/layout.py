"""Layout heuristics that decide when the fast path must escalate."""

from __future__ import annotations

from dataclasses import dataclass

_MIN_CHARS = 120
_MAX_OVERLAP = 0.25
_MIN_WORDS = 8


@dataclass(frozen=True)
class WordBox:
    x0: float
    x1: float


@dataclass(frozen=True)
class FastExtract:
    text: str
    char_count: int
    overlap_ratio: float
    complex_tables: bool


def needs_docling(*, char_count: int, overlap_ratio: float, complex_tables: bool) -> bool:
    """Escalate on low text, overlapping columns, or a wide table."""
    if char_count < _MIN_CHARS:
        return True
    if overlap_ratio > _MAX_OVERLAP:
        return True
    return complex_tables


def multi_column_overlap_ratio(words: list[WordBox], page_width: float) -> float:
    """Fraction of words whose x-span crosses a word centered on the other half."""
    if len(words) < _MIN_WORDS or page_width <= 0:
        return 0.0
    mid = page_width / 2
    left = [word for word in words if _center(word) < mid]
    right = [word for word in words if _center(word) >= mid]
    if not left or not right:
        return 0.0
    crossed = _crossing(left, right) + _crossing(right, left)
    return crossed / len(words)


def _center(word: WordBox) -> float:
    return (word.x0 + word.x1) / 2


def _crossing(group: list[WordBox], other: list[WordBox]) -> int:
    return sum(1 for word in group if _hits(word, other))


def _hits(word: WordBox, other: list[WordBox]) -> bool:
    return any(word.x0 < item.x1 and item.x0 < word.x1 for item in other)
