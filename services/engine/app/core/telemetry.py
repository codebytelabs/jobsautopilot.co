"""Structured logging with PII scrubbing, Langfuse OTel propagation, and PostHog flags."""

from __future__ import annotations

import logging
import re
import sys
from collections.abc import Iterator, Mapping, MutableMapping
from contextlib import contextmanager
from typing import Any, TextIO, cast

import httpx
import structlog
from langfuse import Langfuse, propagate_attributes
from langfuse.types import TraceContext
from opentelemetry.sdk.trace.export import SpanExporter
from structlog.typing import FilteringBoundLogger

from app.core.config import TelemetrySettings

REDACTED_VALUE = "[REDACTED]"
_MAX_REDACT_DEPTH = 10

_SENSITIVE_KEYS = frozenset({
    "email",
    "e_mail",
    "phone",
    "phone_number",
    "mobile",
    "raw_resume",
    "rawresume",
    "resume_text",
    "resumetext",
    "authorization",
    "cookie",
    "set_cookie",
    "access_token",
    "accesstoken",
    "refresh_token",
    "refreshtoken",
    "id_token",
    "idtoken",
    "api_key",
    "apikey",
    "secret",
    "secret_key",
    "password",
    "passwd",
    "ssn",
    "nric",
    "fin",
})

_SENSITIVE_SUFFIXES = (
    "_email",
    "_phone",
    "_authorization",
    "_cookie",
    "_access_token",
    "_refresh_token",
    "_secret",
    "_password",
)

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_SG_NRIC_FIN_RE = re.compile(r"\b[STFGM]\d{7}[A-Z]\b")
_US_SSN_RE = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
_BEARER_RE = re.compile(r"Bearer\s+[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)
_INTL_PHONE_RE = re.compile(
    r"\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b"
)
_TRACE_ID_RE = re.compile(r"^[0-9a-f]{32}$")


def _is_sensitive_key(key: str) -> bool:
    normalized = re.sub(r"[^a-z0-9]+", "_", key.lower())
    compact = normalized.replace("_", "")
    if normalized in _SENSITIVE_KEYS or compact in _SENSITIVE_KEYS:
        return True
    return normalized.endswith(_SENSITIVE_SUFFIXES)


def redact_pii_string(value: str) -> str:
    """Scrub emails, SG NRIC/FIN, US SSN, bearer tokens, and phone numbers from text."""
    scrubbed = _BEARER_RE.sub(f"Bearer {REDACTED_VALUE}", value)
    scrubbed = _EMAIL_RE.sub(REDACTED_VALUE, scrubbed)
    scrubbed = _SG_NRIC_FIN_RE.sub(REDACTED_VALUE, scrubbed)
    scrubbed = _US_SSN_RE.sub(REDACTED_VALUE, scrubbed)
    return _INTL_PHONE_RE.sub(REDACTED_VALUE, scrubbed)


def redact_pii(value: object, *, _seen: set[int] | None = None, _depth: int = 0) -> object:
    """Recursively redact sensitive keys and PII regex patterns from arbitrary payloads."""
    if value is None or isinstance(value, bool | int | float):
        return value
    if isinstance(value, str):
        return redact_pii_string(value)
    if _depth >= _MAX_REDACT_DEPTH:
        return "[MAX_DEPTH]"
    seen = set() if _seen is None else _seen
    obj_id = id(value)
    if obj_id in seen:
        return "[CIRCULAR]"
    seen.add(obj_id)
    if isinstance(value, Mapping):
        return {
            str(k): REDACTED_VALUE
            if _is_sensitive_key(str(k))
            else redact_pii(v, _seen=seen, _depth=_depth + 1)
            for k, v in value.items()
        }
    if isinstance(value, list | tuple):
        return [redact_pii(item, _seen=seen, _depth=_depth + 1) for item in value]
    return redact_pii_string(str(value))


def scrub_pii_processor(
    _logger: object,
    _method_name: str,
    event_dict: MutableMapping[str, Any],
) -> MutableMapping[str, Any]:
    """Structlog processor stripping sensitive fields and PII patterns before emission."""
    for key in list(event_dict.keys()):
        if _is_sensitive_key(key):
            event_dict[key] = REDACTED_VALUE
        else:
            event_dict[key] = redact_pii(event_dict[key])
    return event_dict


def configure_logging(log_level: str = "INFO", *, stream: TextIO | None = None) -> None:
    """Configure structlog JSON stdout emission with mandatory PII scrubbing."""
    level_num = getattr(logging, log_level.upper(), logging.INFO)
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            scrub_pii_processor,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(level_num),
        logger_factory=structlog.PrintLoggerFactory(file=stream or sys.stdout),
        cache_logger_on_first_use=False,
    )


def get_logger(name: str = "jobsautopilot.engine") -> FilteringBoundLogger:
    """Return a typed structlog logger bound with the given logger name."""
    return cast(FilteringBoundLogger, structlog.get_logger(name))


def generate_trace_id(seed: str | None = None) -> str:
    """Generate a 32-hex W3C/Langfuse trace identifier."""
    return Langfuse.create_trace_id(seed=seed)


def is_valid_trace_id(trace_id: str) -> bool:
    """Return True when trace_id is a valid 32-character lowercase hex OTel ID."""
    return bool(_TRACE_ID_RE.match(trace_id))


def create_langfuse_client(
    settings: TelemetrySettings,
    *,
    span_exporter: SpanExporter | None = None,
) -> Langfuse:
    """Create a Langfuse OTel client, safely disabled when keys are placeholders."""
    has_keys = (
        bool(settings.langfuse_public_key)
        and bool(settings.langfuse_secret_key)
        and "replace_me" not in settings.langfuse_public_key
        and "replace_me" not in settings.langfuse_secret_key
    )
    enabled = settings.tracing_enabled and (has_keys or span_exporter is not None)
    return Langfuse(
        public_key=settings.langfuse_public_key or "pk-lf-disabled",
        secret_key=settings.langfuse_secret_key or "sk-lf-disabled",
        host=settings.langfuse_host,
        tracing_enabled=enabled,
        span_exporter=span_exporter,
    )


@contextmanager
def langfuse_trace_context(
    client: Langfuse,
    name: str,
    *,
    trace_id: str | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    metadata: Mapping[str, object] | None = None,
) -> Iterator[str]:
    """Propagate trace_id across Langfuse OTel observations and structlog contextvars."""
    resolved = trace_id if trace_id and is_valid_trace_id(trace_id) else generate_trace_id()
    safe_meta = cast(
        dict[str, Any] | None,
        redact_pii(dict(metadata)) if metadata is not None else None,
    )
    tokens = structlog.contextvars.bind_contextvars(trace_id=resolved)
    try:
        trace_ctx = TraceContext(trace_id=resolved)
        with (
            client.start_as_current_observation(name=name, trace_context=trace_ctx),
            propagate_attributes(
                user_id=user_id,
                session_id=session_id,
                metadata=safe_meta,
            ),
        ):
            yield resolved
    finally:
        structlog.contextvars.reset_contextvars(**tokens)


class PostHogClient:
    """Lightweight httpx-backed PostHog analytics and kill-switch reader."""

    def __init__(
        self,
        settings: TelemetrySettings,
        *,
        http_client: httpx.Client | None = None,
    ) -> None:
        self._api_key = settings.posthog_key
        self._host = settings.posthog_host.rstrip("/")
        self._enabled = bool(self._api_key) and "replace_me" not in self._api_key
        self._client = http_client or httpx.Client(timeout=3.0)

    def capture(
        self,
        distinct_id: str,
        event: str,
        properties: Mapping[str, object] | None = None,
        *,
        trace_id: str | None = None,
    ) -> bool:
        """Capture an analytics event with PII scrubbed before HTTP emission."""
        if not self._enabled:
            return False
        scrubbed = cast(dict[str, object], redact_pii(dict(properties or {})))
        resolved_trace = (
            trace_id if trace_id and is_valid_trace_id(trace_id) else generate_trace_id()
        )
        payload = {
            "api_key": self._api_key,
            "event": event,
            "distinct_id": distinct_id,
            "properties": {**scrubbed, "trace_id": resolved_trace},
        }
        resp = self._client.post(f"{self._host}/capture/", json=payload)
        return resp.status_code < 400

    def is_kill_switch_enabled(
        self,
        flag_key: str,
        distinct_id: str,
        *,
        default: bool = False,
    ) -> bool:
        """Evaluate a PostHog feature-flag kill switch with fail-safe fallback."""
        if not self._enabled:
            return default
        try:
            resp = self._client.post(
                f"{self._host}/decide/?v=3",
                json={"api_key": self._api_key, "distinct_id": distinct_id},
            )
            if resp.status_code >= 400:
                return default
            data = cast(dict[str, object], resp.json())
            flags = data.get("featureFlags")
            if isinstance(flags, dict) and flag_key in flags:
                return bool(flags[flag_key])
            return default
        except httpx.HTTPError:
            return default
