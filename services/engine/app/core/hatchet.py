"""Hatchet workflow broker, strict event contracts, and per-ATS rate-limit keys."""

from __future__ import annotations

import re
from collections.abc import Mapping
from typing import Annotated, Any, Literal, Protocol, cast, get_args

from hatchet_sdk import ClientConfig, ClientTLSConfig, Hatchet
from pydantic import BaseModel, ConfigDict, Field

from app.core.config import HatchetSettings
from app.core.telemetry import generate_trace_id, is_valid_trace_id

WorkflowEventName = Literal[
    "resume.uploaded", "profile.parsed", "fact.confirmed", "job.ingested",
    "job.extracted", "job.scored", "document.generated", "document.verified",
    "application.approved", "application.submitted", "adapter.run",
    "billing.paid", "account.purged",
]
WORKFLOW_EVENT_NAMES: tuple[WorkflowEventName, ...] = get_args(WorkflowEventName)

AtsRateLimitKey = Literal[
    "ats:greenhouse", "ats:lever", "ats:ashby", "ats:smartrecruiters",
    "ats:personio", "ats:recruitee", "ats:workable",
]
ATS_RATE_LIMIT_KEYS: tuple[AtsRateLimitKey, ...] = get_args(AtsRateLimitKey)
RateLimitDurationLiteral = Literal["SECOND", "MINUTE", "HOUR", "DAY", "WEEK", "MONTH", "YEAR"]


class AtsRateLimitRule(BaseModel):
    """Per-ATS-host Hatchet rate-limit specification."""

    model_config = ConfigDict(strict=True, extra="forbid")
    key: AtsRateLimitKey
    limit: int = Field(ge=1)
    duration: RateLimitDurationLiteral = "MINUTE"


ATS_RATE_LIMIT_DEFAULTS: dict[AtsRateLimitKey, AtsRateLimitRule] = {
    "ats:greenhouse": AtsRateLimitRule(key="ats:greenhouse", limit=20, duration="MINUTE"),
    "ats:lever": AtsRateLimitRule(key="ats:lever", limit=15, duration="MINUTE"),
    "ats:ashby": AtsRateLimitRule(key="ats:ashby", limit=15, duration="MINUTE"),
    "ats:smartrecruiters": AtsRateLimitRule(key="ats:smartrecruiters", limit=15, duration="MINUTE"),
    "ats:personio": AtsRateLimitRule(key="ats:personio", limit=12, duration="MINUTE"),
    "ats:recruitee": AtsRateLimitRule(key="ats:recruitee", limit=15, duration="MINUTE"),
    "ats:workable": AtsRateLimitRule(key="ats:workable", limit=12, duration="MINUTE"),
}

_UUID_RE = r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
_UuidStr = Annotated[str, Field(pattern=_UUID_RE)]
_NonEmptyStr = Annotated[str, Field(min_length=1)]
_DocxMime = Literal[
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]
_CountryPack = Literal["us", "uk", "de_dach", "nl_eu", "sg_apac", "au", "in", "gulf_mena"]


class _StrictEventPayload(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    trace_id: str | None = Field(default=None, pattern=r"^[0-9a-f]{32}$")

class ResumeUploadedEvent(_StrictEventPayload):
    user_id: _UuidStr
    document_id: _UuidStr
    storage_key: _NonEmptyStr
    mime_type: _DocxMime
    sha256: str = Field(min_length=64, max_length=64)
    size_bytes: int = Field(gt=0)

class ProfileParsedEvent(_StrictEventPayload):
    user_id: _UuidStr
    document_id: _UuidStr
    extracted_node_count: int = Field(ge=0)
    parser_engine: Literal["pdfplumber", "mammoth", "docling"]

class FactConfirmedEvent(_StrictEventPayload):
    user_id: _UuidStr
    node_ids: list[_UuidStr] = Field(min_length=1)
    confirmed_count: int = Field(gt=0)

class JobIngestedEvent(_StrictEventPayload):
    job_id: _UuidStr
    source: _NonEmptyStr
    external_job_id: _NonEmptyStr
    ats_host: _NonEmptyStr

class JobExtractedEvent(_StrictEventPayload):
    job_id: _UuidStr
    prompt_injection_detected: bool
    confidence: float = Field(ge=0.0, le=1.0)

class JobScoredEvent(_StrictEventPayload):
    user_id: _UuidStr
    job_id: _UuidStr
    score_card_id: _UuidStr
    total_score: float = Field(ge=0.0, le=100.0)
    grade: Literal["A", "B", "C", "D", "F"]

class DocumentGeneratedEvent(_StrictEventPayload):
    user_id: _UuidStr
    job_id: _UuidStr
    document_id: _UuidStr
    kind: Literal["resume", "cover_note", "referral_dm"]
    country_pack: _CountryPack

class DocumentVerifiedEvent(_StrictEventPayload):
    user_id: _UuidStr
    document_id: _UuidStr
    export_verified: bool
    page_count: int = Field(gt=0)
    ats_parse_score: float = Field(ge=0.0, le=100.0)

class ApplicationApprovedEvent(_StrictEventPayload):
    user_id: _UuidStr
    application_id: _UuidStr
    job_id: _UuidStr
    document_id: _UuidStr
    tier: Literal["T0", "T1", "T2", "T3"]

class ApplicationSubmittedEvent(_StrictEventPayload):
    user_id: _UuidStr
    application_id: _UuidStr
    job_id: _UuidStr
    adapter_id: _NonEmptyStr
    submitted_at: _NonEmptyStr

class AdapterRunEvent(_StrictEventPayload):
    adapter_id: _NonEmptyStr
    ats_host: _NonEmptyStr
    rate_limit_key: AtsRateLimitKey
    success: bool
    duration_ms: int = Field(ge=0)

class BillingPaidEvent(_StrictEventPayload):
    user_id: _UuidStr
    provider: Literal["stripe", "razorpay"]
    plan_code: _NonEmptyStr
    event_id: _NonEmptyStr
    amount_minor: int = Field(ge=0)
    currency: str = Field(min_length=3, max_length=3)

class AccountPurgedEvent(_StrictEventPayload):
    user_id: _UuidStr
    purge_request_id: _UuidStr
    storage_objects_deleted: int = Field(ge=0)
    db_rows_deleted: int = Field(ge=0)
    completed_at: _NonEmptyStr


EVENT_PAYLOAD_MODELS: dict[WorkflowEventName, type[_StrictEventPayload]] = {
    "resume.uploaded": ResumeUploadedEvent, "profile.parsed": ProfileParsedEvent,
    "fact.confirmed": FactConfirmedEvent, "job.ingested": JobIngestedEvent,
    "job.extracted": JobExtractedEvent, "job.scored": JobScoredEvent,
    "document.generated": DocumentGeneratedEvent, "document.verified": DocumentVerifiedEvent,
    "application.approved": ApplicationApprovedEvent,
    "application.submitted": ApplicationSubmittedEvent,
    "adapter.run": AdapterRunEvent, "billing.paid": BillingPaidEvent,
    "account.purged": AccountPurgedEvent,
}
_HOST_PATTERNS: tuple[tuple[re.Pattern[str], AtsRateLimitKey], ...] = (
    (re.compile(r"greenhouse", re.IGNORECASE), "ats:greenhouse"),
    (re.compile(r"lever", re.IGNORECASE), "ats:lever"),
    (re.compile(r"ashby", re.IGNORECASE), "ats:ashby"),
    (re.compile(r"smartrecruiters", re.IGNORECASE), "ats:smartrecruiters"),
    (re.compile(r"personio", re.IGNORECASE), "ats:personio"),
    (re.compile(r"recruitee", re.IGNORECASE), "ats:recruitee"),
    (re.compile(r"workable", re.IGNORECASE), "ats:workable"),
)


def resolve_ats_rate_limit_key(ats_host_or_adapter: str) -> AtsRateLimitKey | None:
    """Resolve an ATS domain or adapter ID to its canonical Hatchet rate-limit key."""
    candidate = ats_host_or_adapter.strip()
    if not candidate:
        return None
    for pattern, key in _HOST_PATTERNS:
        if pattern.search(candidate):
            return key
    return None


def validate_event_payload(
    event_name: WorkflowEventName, payload: Mapping[str, object]
) -> _StrictEventPayload:
    """Strictly validate a Hatchet workflow event payload against its canonical schema."""
    return EVENT_PAYLOAD_MODELS[event_name].model_validate(dict(payload))


class HatchetEventsProtocol(Protocol):
    def push(
        self, event_key: str, payload: dict[str, Any], *,
        additional_metadata: dict[str, Any] | None = None, scope: str | None = None,
    ) -> object: ...
    async def aio_push(
        self, event_key: str, payload: dict[str, Any], *,
        additional_metadata: dict[str, Any] | None = None, scope: str | None = None,
    ) -> object: ...


class HatchetRateLimitsProtocol(Protocol):
    def put(
        self, key: str, limit: int, *, duration: RateLimitDurationLiteral = "SECOND"
    ) -> None: ...
    async def aio_put(
        self, key: str, limit: int, *, duration: RateLimitDurationLiteral = "SECOND"
    ) -> None: ...


class HatchetClientProtocol(Protocol):
    @property
    def events(self) -> HatchetEventsProtocol: ...
    @property
    def rate_limits(self) -> HatchetRateLimitsProtocol: ...


def create_hatchet_client(settings: HatchetSettings) -> Hatchet:
    """Instantiate a configured Hatchet Python client from EngineSettings."""
    if not settings.client_token or "replace_from" in settings.client_token:
        raise ValueError("HATCHET_CLIENT_TOKEN must be configured with a valid Hatchet API token.")
    return Hatchet(config=ClientConfig(
        token=settings.client_token,
        host_port=settings.host_port,
        namespace=settings.namespace,
        tls_config=ClientTLSConfig(strategy=settings.tls_strategy),
    ))


class HatchetWorkflowBroker:
    """Typed Hatchet event publisher and ATS rate-limit registrar with OTel trace propagation."""

    def __init__(self, client: Hatchet | HatchetClientProtocol) -> None:
        self._client = client

    def _prepare_event(
        self, event_name: WorkflowEventName, payload: Mapping[str, object],
        trace_id: str | None, additional_metadata: Mapping[str, str] | None,
    ) -> tuple[str, dict[str, Any], dict[str, Any]]:
        validated = validate_event_payload(event_name, payload)
        candidate = trace_id or validated.trace_id
        resolved = candidate if candidate and is_valid_trace_id(candidate) else generate_trace_id()
        enriched = validated.model_dump()
        enriched["trace_id"] = resolved
        meta: dict[str, Any] = dict(additional_metadata or {})
        meta["trace_id"] = resolved
        return resolved, enriched, meta

    def push_event(
        self, event_name: WorkflowEventName, payload: Mapping[str, object], *,
        trace_id: str | None = None, additional_metadata: Mapping[str, str] | None = None,
        scope: str | None = None,
    ) -> tuple[str, object]:
        """Synchronously validate and push a Hatchet workflow event with trace_id."""
        resolved, enriched, meta = self._prepare_event(
            event_name, payload, trace_id, additional_metadata
        )
        res = self._client.events.push(event_name, enriched, additional_metadata=meta, scope=scope)
        return resolved, res

    async def aio_push_event(
        self, event_name: WorkflowEventName, payload: Mapping[str, object], *,
        trace_id: str | None = None, additional_metadata: Mapping[str, str] | None = None,
        scope: str | None = None,
    ) -> tuple[str, object]:
        """Asynchronously validate and push a Hatchet workflow event with trace_id."""
        resolved, enriched, meta = self._prepare_event(
            event_name, payload, trace_id, additional_metadata
        )
        res = await self._client.events.aio_push(
            event_name, enriched, additional_metadata=meta, scope=scope
        )
        return resolved, res

    def ensure_ats_rate_limits(
        self, overrides: Mapping[AtsRateLimitKey, int] | None = None
    ) -> list[AtsRateLimitKey]:
        """Synchronously register all 7 canonical ATS rate-limit keys in Hatchet."""
        for key in ATS_RATE_LIMIT_KEYS:
            rule = ATS_RATE_LIMIT_DEFAULTS[key]
            limit = overrides[key] if overrides and key in overrides else rule.limit
            self._client.rate_limits.put(key, limit, duration=rule.duration)
        return list(ATS_RATE_LIMIT_KEYS)

    async def aio_ensure_ats_rate_limits(
        self, overrides: Mapping[AtsRateLimitKey, int] | None = None
    ) -> list[AtsRateLimitKey]:
        """Asynchronously register all 7 canonical ATS rate-limit keys in Hatchet."""
        for key in ATS_RATE_LIMIT_KEYS:
            rule = ATS_RATE_LIMIT_DEFAULTS[key]
            limit = overrides[key] if overrides and key in overrides else rule.limit
            await self._client.rate_limits.aio_put(key, limit, duration=rule.duration)
        return list(ATS_RATE_LIMIT_KEYS)


def ensure_cast_client(client: Hatchet) -> HatchetClientProtocol:
    """Helper verifying Hatchet satisfies HatchetClientProtocol."""
    return cast(HatchetClientProtocol, client)
