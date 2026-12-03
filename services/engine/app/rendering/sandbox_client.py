"""HTTP client for POST /compile. Tests inject the transport."""

from __future__ import annotations

import json
from collections.abc import Callable
from dataclasses import dataclass

Transport = Callable[[str, bytes, float], tuple[int, bytes]]


@dataclass(frozen=True, slots=True)
class CompileResponse:
    pdf_base64: str
    page_count: float
    last_page_fill_ratio: float
    ats_parse_score: float
    compile_ms: int


class SandboxError(Exception):
    def __init__(self, status: int, body: str) -> None:
        super().__init__(body)
        self.status = status


def compile_pdf(source: str, transport: Transport, timeout_s: float = 10.0) -> CompileResponse:
    status, body = transport("/compile", source.encode(), timeout_s)
    if status != 200:
        raise SandboxError(status, body.decode("utf-8", "replace"))
    return _parse(body)


def _parse(body: bytes) -> CompileResponse:
    payload: object = json.loads(body.decode())
    if not isinstance(payload, dict):
        raise SandboxError(502, "compile response was not an object")
    return CompileResponse(
        pdf_base64=str(payload["pdf_base64"]),
        page_count=float(payload["page_count"]),
        last_page_fill_ratio=float(payload["last_page_fill_ratio"]),
        ats_parse_score=float(payload["ats_parse_score"]),
        compile_ms=int(payload["compile_ms"]),
    )
