"""Comprehensive unit tests for Hatchet broker, R2/MinIO storage, and telemetry/PII scrubbing."""

from __future__ import annotations

import io
import json
import os
from typing import Any

import httpx
import pytest
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from pydantic import ValidationError

from app.core import (
    ATS_RATE_LIMIT_KEYS,
    MAX_RESUME_UPLOAD_BYTES,
    REDACTED_VALUE,
    WORKFLOW_EVENT_NAMES,
    EngineSettings,
    HatchetWorkflowBroker,
    PostHogClient,
    R2StorageService,
    StorageOperationError,
    StorageSettings,
    StorageValidationError,
    TelemetrySettings,
    build_resume_storage_key,
    configure_logging,
    create_langfuse_client,
    generate_trace_id,
    get_logger,
    is_valid_trace_id,
    langfuse_trace_context,
    resolve_ats_rate_limit_key,
    validate_event_payload,
    validate_resume_upload,
)
from app.core.hatchet import RateLimitDurationLiteral
from app.core.storage import create_s3_client

USER_ID = "11111111-1111-4111-8111-111111111111"
OTHER_USER_ID = "22222222-2222-4222-8222-222222222222"
DOC_ID = "33333333-3333-4333-8333-333333333333"
PDF_BYTES = b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n"
DOCX_BYTES = b"PK\x03\x04\x14\x00\x06\x00fake-docx"


class _FakeS3Client:
    def __init__(self, *, fail_delete: bool = False) -> None:
        self.objects: dict[str, bytes] = {}
        self.put_calls: list[dict[str, Any]] = []
        self.list_calls = 0
        self.fail_delete = fail_delete

    def head_bucket(self, **kwargs: object) -> object:
        return {"Bucket": kwargs.get("Bucket")}

    def create_bucket(self, **kwargs: object) -> object:
        return {"Bucket": kwargs.get("Bucket")}

    def put_object(self, **kwargs: object) -> object:
        self.put_calls.append(dict(kwargs))
        self.objects[str(kwargs["Key"])] = bytes(kwargs["Body"])  # type: ignore[arg-type]
        return {"ETag": "mock-etag"}

    def generate_presigned_url(
        self, ClientMethod: str, Params: dict[str, str], ExpiresIn: int
    ) -> str:
        return (
            f"http://localhost:9000/{Params['Bucket']}/{Params['Key']}"
            f"?method={ClientMethod}&X-Amz-Expires={ExpiresIn}"
        )

    def list_objects_v2(self, **kwargs: object) -> dict[str, object]:
        prefix = str(kwargs["Prefix"])
        token = kwargs.get("ContinuationToken")
        keys = sorted(
            k for k in self.objects
            if k.startswith(prefix) and (token is None or k > str(token))
        )
        self.list_calls += 1
        if self.list_calls == 1 and len(keys) > 1:
            return {
                "Contents": [{"Key": keys[0]}],
                "IsTruncated": True,
                "NextContinuationToken": keys[0],
            }
        return {"Contents": [{"Key": k} for k in keys], "IsTruncated": False}

    def delete_objects(self, **kwargs: object) -> dict[str, object]:
        delete_cfg = kwargs["Delete"]
        assert isinstance(delete_cfg, dict)
        items = delete_cfg["Objects"]
        if self.fail_delete:
            return {"Errors": [{"Key": items[0]["Key"], "Message": "AccessDenied"}]}
        for item in items:
            self.objects.pop(item["Key"], None)
        return {"Errors": []}


class _FakeEventsClient:
    def __init__(self) -> None:
        self.pushed: list[tuple[str, dict[str, Any], dict[str, Any] | None]] = []

    def push(
        self,
        event_key: str,
        payload: dict[str, Any],
        *,
        additional_metadata: dict[str, Any] | None = None,
        scope: str | None = None,
    ) -> object:
        self.pushed.append((event_key, payload, additional_metadata))
        return {"event": event_key, "scope": scope}

    async def aio_push(
        self,
        event_key: str,
        payload: dict[str, Any],
        *,
        additional_metadata: dict[str, Any] | None = None,
        scope: str | None = None,
    ) -> object:
        return self.push(event_key, payload, additional_metadata=additional_metadata, scope=scope)


class _FakeRateLimitsClient:
    def __init__(self) -> None:
        self.upserted: list[tuple[str, int, RateLimitDurationLiteral]] = []

    def put(self, key: str, limit: int, *, duration: RateLimitDurationLiteral = "SECOND") -> None:
        self.upserted.append((key, limit, duration))

    async def aio_put(
        self, key: str, limit: int, *, duration: RateLimitDurationLiteral = "SECOND"
    ) -> None:
        self.put(key, limit, duration=duration)


class _FakeHatchetClient:
    def __init__(self) -> None:
        self._events = _FakeEventsClient()
        self._rate_limits = _FakeRateLimitsClient()

    @property
    def events(self) -> _FakeEventsClient:
        return self._events

    @property
    def rate_limits(self) -> _FakeRateLimitsClient:
        return self._rate_limits


def test_engine_settings_and_storage_endpoint_resolution() -> None:
    """Verify strict EngineSettings parsing for local MinIO and production R2."""
    minio_cfg = EngineSettings.from_env({
        "S3_ENDPOINT_URL": "http://localhost:9000",
        "R2_BUCKET_NAME": "ja-local",
        "R2_SIGNED_URL_TTL_SECONDS": "300",
    })
    assert minio_cfg.storage.resolved_endpoint_url == "http://localhost:9000"
    assert minio_cfg.storage.addressing_style == "path"

    r2_cfg = EngineSettings.from_env({"R2_ACCOUNT_ID": "cf_acct_123"})
    assert r2_cfg.storage.resolved_endpoint_url == "https://cf_acct_123.r2.cloudflarestorage.com"
    assert r2_cfg.storage.addressing_style == "auto"

    with pytest.raises(ValidationError):
        StorageSettings(signed_url_ttl_seconds=301)


def test_storage_magic_bytes_keys_encryption_presign_and_prefix_purge() -> None:
    """Verify key derivation, magic bytes, SSE headers, 300s presign, and prefix purge."""
    expected_key = f"users/{USER_ID}/resumes/{DOC_ID}.pdf"
    assert build_resume_storage_key(USER_ID, DOC_ID, "pdf") == expected_key
    with pytest.raises(StorageValidationError):
        build_resume_storage_key("../escape", DOC_ID, "pdf")

    assert validate_resume_upload(PDF_BYTES, "pdf").ext == "pdf"
    assert validate_resume_upload(DOCX_BYTES, "docx").ext == "docx"
    with pytest.raises(StorageValidationError):
        validate_resume_upload(b"")
    with pytest.raises(StorageValidationError):
        validate_resume_upload(b"#!/bin/sh\necho bad")
    with pytest.raises(StorageValidationError):
        validate_resume_upload(PDF_BYTES + b"0" * MAX_RESUME_UPLOAD_BYTES)

    fake_s3 = _FakeS3Client()
    service = R2StorageService(StorageSettings(), client=fake_s3)
    receipt = service.upload_resume(USER_ID, DOC_ID, PDF_BYTES, "pdf")
    service.upload_resume(USER_ID, "doc-2", DOCX_BYTES, "docx")
    service.upload_resume(OTHER_USER_ID, "other-doc", PDF_BYTES, "pdf")

    assert receipt.server_side_encryption == "AES256"
    assert fake_s3.put_calls[0]["ServerSideEncryption"] == "AES256"
    url = service.create_resume_download_url(USER_ID, DOC_ID, "pdf")
    assert "X-Amz-Expires=300" in url

    with pytest.raises(StorageValidationError):
        service.create_presigned_download_url(
            f"users/{OTHER_USER_ID}/resumes/other-doc.pdf", user_id=USER_ID
        )
    with pytest.raises(StorageValidationError):
        service.create_resume_download_url(USER_ID, DOC_ID, "pdf", expires_in_seconds=301)

    purged = service.delete_user_prefix(USER_ID)
    assert purged.deleted_count == 2
    assert list(fake_s3.objects.keys()) == [f"users/{OTHER_USER_ID}/resumes/other-doc.pdf"]


def test_real_boto3_sigv4_signing_and_live_minio_hook() -> None:
    """Verify real boto3 SigV4 URL generation locally and optional LIVE_MINIO_URL round-trip."""
    live_url = os.getenv("LIVE_MINIO_URL")
    settings = StorageSettings(s3_endpoint_url=live_url or "http://127.0.0.1:9000")
    real_client = create_s3_client(settings)
    service = R2StorageService(settings, client=real_client)
    signed = service.create_resume_download_url(USER_ID, DOC_ID, "pdf")
    assert "X-Amz-Expires=300" in signed
    assert "X-Amz-Signature=" in signed

    if live_url:
        service.ensure_bucket()
        service.upload_resume(USER_ID, DOC_ID, PDF_BYTES, "pdf")
        resp = httpx.get(signed, timeout=5.0)
        assert resp.status_code == 200
        assert resp.content == PDF_BYTES
        assert service.delete_user_prefix(USER_ID).deleted_count >= 1

    failing_service = R2StorageService(settings, client=_FakeS3Client(fail_delete=True))
    failing_service.upload_resume(USER_ID, DOC_ID, PDF_BYTES, "pdf")
    with pytest.raises(StorageOperationError):
        failing_service.delete_user_prefix(USER_ID)


def test_structlog_pii_scrubbing_and_langfuse_posthog_telemetry() -> None:
    """Prove raw_resume, email, phone, tokens, NRIC, and SSN emit as [REDACTED]."""
    buf = io.StringIO()
    configure_logging("INFO", stream=buf)
    logger = get_logger("test.engine")

    exporter = InMemorySpanExporter()
    telemetry_cfg = TelemetrySettings(
        posthog_key="phc_test_key",
        posthog_host="https://us.i.posthog.com",
        tracing_enabled=True,
    )
    lf_client = create_langfuse_client(telemetry_cfg, span_exporter=exporter)
    trace_id = generate_trace_id("ja-005-seed")
    assert is_valid_trace_id(trace_id)

    with langfuse_trace_context(
        lf_client,
        "hatchet.resume.uploaded",
        trace_id=trace_id,
        user_id=USER_ID,
        metadata={"email": "leak@example.com", "document_id": DOC_ID},
    ) as active_trace_id:
        assert active_trace_id == trace_id
        logger.info(
            "Processed resume for alice@example.com NRIC S1234567A SSN 123-45-6789",
            email="alice@example.com",
            phone="+65 9123 4567",
            raw_resume="Alice Tan\nStaff Systems Engineer",
            authorization="Bearer secret.jwt.token",
            cookie="session=xyz",
            access_token="tok_secret",
            document_id=DOC_ID,
        )
    lf_client.flush()
    spans = exporter.get_finished_spans()
    assert len(spans) == 1
    assert f"{spans[0].context.trace_id:032x}" == trace_id
    lf_client.shutdown()

    log_entry = json.loads(buf.getvalue().strip())
    assert log_entry["trace_id"] == trace_id
    assert log_entry["document_id"] == DOC_ID
    assert log_entry["email"] == REDACTED_VALUE
    assert log_entry["phone"] == REDACTED_VALUE
    assert log_entry["raw_resume"] == REDACTED_VALUE
    assert log_entry["authorization"] == REDACTED_VALUE
    assert log_entry["cookie"] == REDACTED_VALUE
    assert log_entry["access_token"] == REDACTED_VALUE
    assert "alice@example.com" not in log_entry["event"]
    assert "S1234567A" not in log_entry["event"]
    assert "123-45-6789" not in log_entry["event"]

    captured: list[dict[str, Any]] = []

    def _handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        if request.url.path.startswith("/capture"):
            captured.append(body)
            return httpx.Response(200, json={"status": 1})
        return httpx.Response(200, json={"featureFlags": {"adapter_kill_switch:greenhouse": True}})

    ph = PostHogClient(
        telemetry_cfg,
        http_client=httpx.Client(transport=httpx.MockTransport(_handler)),
    )
    assert ph.capture(USER_ID, "resume.uploaded", {"email": "leak@example.com"}, trace_id=trace_id)
    assert captured[0]["properties"]["email"] == REDACTED_VALUE
    assert captured[0]["properties"]["trace_id"] == trace_id
    assert ph.is_kill_switch_enabled("adapter_kill_switch:greenhouse", USER_ID) is True
    assert ph.is_kill_switch_enabled("missing_flag", USER_ID, default=False) is False


async def test_hatchet_event_contracts_rate_limits_and_trace_propagation() -> None:
    """Verify all 13 event contracts, strict validation, trace propagation, and 7 ATS keys."""
    assert len(WORKFLOW_EVENT_NAMES) == 13
    assert len(ATS_RATE_LIMIT_KEYS) == 7
    assert resolve_ats_rate_limit_key("boards.greenhouse.io") == "ats:greenhouse"
    assert resolve_ats_rate_limit_key("unknown.example.com") is None

    with pytest.raises(ValidationError):
        validate_event_payload("resume.uploaded", {"user_id": USER_ID, "extra": "bad"})

    fake_hatchet = _FakeHatchetClient()
    broker = HatchetWorkflowBroker(fake_hatchet)
    trace_id = generate_trace_id("wf-push")
    pushed_trace, _ = await broker.aio_push_event(
        "resume.uploaded",
        {
            "user_id": USER_ID,
            "document_id": DOC_ID,
            "storage_key": f"users/{USER_ID}/resumes/{DOC_ID}.pdf",
            "mime_type": "application/pdf",
            "sha256": "a" * 64,
            "size_bytes": 2048,
        },
        trace_id=trace_id,
    )
    assert pushed_trace == trace_id
    assert fake_hatchet.events.pushed[0][1]["trace_id"] == trace_id
    assert fake_hatchet.events.pushed[0][2] == {"trace_id": trace_id}

    registered = await broker.aio_ensure_ats_rate_limits()
    assert registered == list(ATS_RATE_LIMIT_KEYS)
    assert [entry[0] for entry in fake_hatchet.rate_limits.upserted] == list(ATS_RATE_LIMIT_KEYS)
