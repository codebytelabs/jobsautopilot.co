"""Tier-2 docling escalation. The docling package is imported only when called."""

from __future__ import annotations

from pathlib import Path

from app.parsers.errors import ResumeParseError


def extract_with_docling(path: Path) -> str:
    """Convert a resume with docling and return Markdown. Tests inject a fake instead."""
    from docling.document_converter import DocumentConverter

    markdown = DocumentConverter().convert(path).document.export_to_markdown()
    if not markdown.strip():
        raise ResumeParseError("docling_empty", "Docling returned no text.", 422)
    return markdown
