"""Magic-byte gate for resume uploads. Rejects executables renamed as PDF."""

from __future__ import annotations

from typing import Literal

from app.core.config import MAX_RESUME_UPLOAD_BYTES
from app.core.storage import detect_document_format
from app.parsers.errors import ResumeParseError

ResumeKind = Literal["pdf", "docx"]


def assert_supported_resume(data: bytes) -> ResumeKind:
    """Accept only non-empty PDF (`%PDF-`) or DOCX (`PK`) payloads up to 10MB."""
    if not data:
        raise ResumeParseError("empty_file", "Resume upload is empty.", 400)
    if len(data) > MAX_RESUME_UPLOAD_BYTES:
        raise ResumeParseError("file_too_large", "Resume exceeds 10MB.", 400)
    kind = detect_document_format(data)
    if kind is None:
        raise ResumeParseError(
            "unsupported_signature",
            "Magic bytes are not PDF (%PDF-) or DOCX (PK zip).",
            400,
        )
    return kind
