"""Tier-1 DOCX extraction via python-docx. Event engine name stays `mammoth`."""

from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.document import Document as DocumentObject
from docx.table import Table

from app.parsers.layout import FastExtract

_COMPLEX_ROWS = 4
_COMPLEX_COLS = 4


def extract_docx(path: Path) -> FastExtract:
    """Read paragraph and table text. Overlap is zero; tables can still escalate."""
    document = Document(str(path))
    lines = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]
    for table in document.tables:
        lines.extend(_table_lines(table))
    text = "\n".join(lines)
    return FastExtract(
        text=text,
        char_count=len(text.strip()),
        overlap_ratio=0.0,
        complex_tables=_docx_complex(document),
    )


def _table_lines(table: Table) -> list[str]:
    lines: list[str] = []
    for row in table.rows:
        cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
        if cells:
            lines.append(" | ".join(cells))
    return lines


def _docx_complex(document: DocumentObject) -> bool:
    for table in document.tables:
        rows = list(table.rows)
        if len(rows) < _COMPLEX_ROWS:
            continue
        width = max((len(row.cells) for row in rows), default=0)
        if width >= _COMPLEX_COLS:
            return True
    return False
