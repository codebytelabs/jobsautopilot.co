"""Reject Typst escapes, unauthorized requests, and low ATS recall before a compile is trusted."""

from __future__ import annotations

import hmac
import os
from collections.abc import Callable
from dataclasses import dataclass

BANNED_DIRECTIVES = ("#read", "#include", "#import")


class CompileRejected(Exception):
    def __init__(self, code: str, status: int = 400) -> None:
        super().__init__(code)
        self.code = code
        self.status = status


@dataclass(frozen=True, slots=True)
class CompileResult:
    pdf_base64: str
    page_count: float
    last_page_fill_ratio: float
    ats_parse_score: float
    compile_ms: int
    paper: str


Compiler = Callable[[str, str], CompileResult]


def reject_typst_injection(source: str) -> None:
    if any(token in source for token in BANNED_DIRECTIVES):
        raise CompileRejected("typst_injection")


def verify_bearer_token(authorization: str | None, expected_token: str | None = None) -> None:
    """Require Bearer token when RENDERCV_SANDBOX_TOKEN is configured."""
    expected = (
        expected_token
        if expected_token is not None
        else os.getenv("RENDERCV_SANDBOX_TOKEN", "")
    ).strip()
    if not expected:
        return
    if not authorization:
        raise CompileRejected("unauthorized", 401)
    parts = authorization.strip().split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise CompileRejected("unauthorized", 401)
    provided = parts[1].strip()
    if not hmac.compare_digest(provided.encode("utf-8"), expected.encode("utf-8")):
        raise CompileRejected("unauthorized", 401)


def ats_parse_score(yaml_tokens: list[str], pdf_tokens: list[str]) -> float:
    if not yaml_tokens:
        return 100.0
    present = set(pdf_tokens)
    hits = sum(1 for token in yaml_tokens if token in present)
    return 100.0 * hits / len(yaml_tokens)


def assert_ats_threshold(score: float) -> None:
    if score < 95.0:
        raise CompileRejected("ATS_PARSE_BELOW_THRESHOLD")


def paper_for_pack(pack_id: str) -> str:
    return "letter" if pack_id == "us" else "a4"


def compact_to_pages(page_count: float, last_fill: float, max_pages: int) -> int | None:
    overflow = page_count > max_pages
    sparse = page_count > 1 and last_fill < 0.15
    if overflow or sparse:
        return max_pages
    return None


def compile_resume(source: str, pack_id: str, compiler: Compiler) -> CompileResult:
    reject_typst_injection(source)
    result = compiler(source, paper_for_pack(pack_id))
    assert_ats_threshold(result.ats_parse_score)
    return result
