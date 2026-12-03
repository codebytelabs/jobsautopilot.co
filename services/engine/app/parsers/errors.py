"""Typed resume ingestion failures mapped to HTTP by the resumes router."""

from __future__ import annotations


class ResumeParseError(Exception):
    """Recoverable parse/upload failure with a stable machine code."""

    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
