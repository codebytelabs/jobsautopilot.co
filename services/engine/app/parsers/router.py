"""Orchestrate fast-path extraction, docling escalation, and schema mapping."""

from __future__ import annotations

import re
import tempfile
import time
from collections.abc import Callable
from pathlib import Path

from app.parsers.docling_fallback import extract_with_docling
from app.parsers.fast_docx import extract_docx
from app.parsers.fast_pdf import extract_pdf
from app.parsers.layout import FastExtract, needs_docling
from app.parsers.magic import assert_supported_resume
from app.parsers.models import ParseOutcome, ParserEngine, ParserTier
from app.parsers.schema_mapper import detect_gaps, map_resume_text

DoclingExtract = Callable[[Path], str]
_NAME = re.compile(r"^[A-Za-z0-9._-]{1,80}$")


def parse_resume_path(path: Path, *, docling_extract: DoclingExtract | None = None) -> ParseOutcome:
    """Parse a PDF or DOCX path. Pass docling_extract in tests; default is real docling."""
    started = time.perf_counter()
    kind = assert_supported_resume(path.read_bytes())
    extract = docling_extract or extract_with_docling
    fast = extract_pdf(path) if kind == "pdf" else extract_docx(path)
    engine_fast: ParserEngine = "pdfplumber" if kind == "pdf" else "mammoth"
    text, tier, engine = _select_text(path, fast, engine_fast, extract)
    parsed = map_resume_text(text)
    return ParseOutcome(
        parsed=parsed,
        detected_gaps=detect_gaps(parsed),
        parser_tier=tier,
        parser_engine=engine,
        char_count=fast.char_count,
        overlap_ratio=fast.overlap_ratio,
        complex_tables=fast.complex_tables,
        elapsed_ms=(time.perf_counter() - started) * 1000,
    )


def parse_resume_bytes(
    data: bytes, *, filename: str, docling_extract: DoclingExtract
) -> ParseOutcome:
    """Write bytes to a temp file so pdfplumber, python-docx, and docling share a path."""
    kind = assert_supported_resume(data)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / _safe_name(filename, kind)
        path.write_bytes(data)
        return parse_resume_path(path, docling_extract=docling_extract)


def _select_text(
    path: Path, fast: FastExtract, engine_fast: ParserEngine, docling_extract: DoclingExtract
) -> tuple[str, ParserTier, ParserEngine]:
    escalate = needs_docling(
        char_count=fast.char_count,
        overlap_ratio=fast.overlap_ratio,
        complex_tables=fast.complex_tables,
    )
    if not escalate:
        return fast.text, "fast", engine_fast
    return docling_extract(path), "docling", "docling"


def _safe_name(filename: str, kind: str) -> str:
    base = Path(filename).name
    if _NAME.fullmatch(base):
        return base
    return f"upload.{kind}"
