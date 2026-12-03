"""LLM call record. Hash only; raw resume text is not stored."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from typing import Literal

LlmCallStatus = Literal["ok", "schema_error", "budget_exceeded"]


@dataclass(frozen=True, slots=True)
class LlmTelemetryRecord:
    sha256: str
    purpose: str
    model: str
    tokens: int
    tokens_in: int
    tokens_out: int
    cache_read_tokens: int
    cost_usd: float
    latency_ms: int
    status: LlmCallStatus


def sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def estimate_tokens(text: str) -> int:
    if text == "":
        return 0
    return (len(text) + 3) // 4


def build_llm_telemetry(
    redacted_request: str,
    purpose: str,
    model: str,
    tokens_in: int,
    tokens_out: int,
    cache_read_tokens: int,
    cost_usd: float,
    latency_ms: int,
    status: LlmCallStatus,
) -> LlmTelemetryRecord:
    return LlmTelemetryRecord(
        sha256=sha256_hex(redacted_request),
        purpose=purpose,
        model=model,
        tokens=tokens_in + tokens_out,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        cache_read_tokens=cache_read_tokens,
        cost_usd=cost_usd,
        latency_ms=latency_ms,
        status=status,
    )
