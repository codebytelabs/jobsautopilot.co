"""Extract JdStruct through the existing router. Cache by sanitized hash."""

from __future__ import annotations

import hashlib
from collections.abc import Callable

from pydantic import BaseModel, ConfigDict

from app.ai.router import RouterCallInput, run_routed_call
from app.ai.untrusted_jd import wrap_untrusted_jd
from app.ingestion.jd_sanitizer import sanitize_jd

Generate = Callable[[str], str]
type JsonObject = dict[str, object]
_CACHE: dict[str, JsonObject] = {}


class JdStruct(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title_family: str | None = None
    seniority: str | None = None


def reset_jd_cache() -> None:
    _CACHE.clear()


def extract_jd(raw: str, generate: Generate, *, nonce: str | None = None) -> JsonObject:
    cleaned = sanitize_jd(raw)
    key = hashlib.sha256(cleaned.encode()).hexdigest()
    cached = _CACHE.get(key)
    if cached is not None:
        return cached
    wrapped = wrap_untrusted_jd(cleaned, nonce)
    result = run_routed_call(
        RouterCallInput(
            task="jd_extract",
            text=wrapped.text,
            generate=generate,
            plan="aim_free",
            spent_today_usd=0,
            call_cost_usd=0.01,
            purpose="jd_extract",
        )
    )
    parsed = JdStruct.model_validate(result.output).model_dump()
    _CACHE[key] = parsed
    return parsed
