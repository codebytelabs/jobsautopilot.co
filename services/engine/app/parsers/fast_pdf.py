"""Tier-1 PDF extraction via pdfplumber."""

from __future__ import annotations

from pathlib import Path

import pdfplumber
from pdfplumber.page import Page

from app.parsers.layout import FastExtract, WordBox, multi_column_overlap_ratio

_COMPLEX_ROWS = 4
_COMPLEX_COLS = 4


def extract_pdf(path: Path) -> FastExtract:
    """Read text, column overlap, and table shape from a digital or scanned PDF."""
    texts: list[str] = []
    ratios: list[float] = []
    complex_tables = False
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            texts.append(page.extract_text() or "")
            ratios.append(_page_overlap(page))
            complex_tables = complex_tables or _page_has_complex_table(page)
    text = "\n".join(texts)
    return FastExtract(
        text=text,
        char_count=len(text.strip()),
        overlap_ratio=max(ratios, default=0.0),
        complex_tables=complex_tables,
    )


def _page_overlap(page: Page) -> float:
    boxes = [box for box in (_word_box(word) for word in page.extract_words()) if box]
    return multi_column_overlap_ratio(boxes, float(page.width))


def _word_box(raw: dict[str, object]) -> WordBox | None:
    x0 = raw.get("x0")
    x1 = raw.get("x1")
    if isinstance(x0, bool) or isinstance(x1, bool):
        return None
    if not isinstance(x0, (int, float)) or not isinstance(x1, (int, float)):
        return None
    return WordBox(x0=float(x0), x1=float(x1))


def _page_has_complex_table(page: Page) -> bool:
    for table in page.extract_tables():
        width = max((len(row) for row in table), default=0)
        if len(table) >= _COMPLEX_ROWS and width >= _COMPLEX_COLS:
            return True
    return False
