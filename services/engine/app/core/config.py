"""Typed configuration contracts for the JobsAutopilot Python engine."""

from __future__ import annotations

import os
from collections.abc import Mapping
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MAX_RESUME_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_SIGNED_URL_TTL_SECONDS = 300


def _parse_bool(raw: str | None, default: bool) -> bool:
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _parse_int(raw: str | None, default: int) -> int:
    if raw is None or not raw.strip():
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


def _parse_tls_strategy(raw: str | None) -> Literal["none", "tls", "mtls"]:
    if raw == "tls":
        return "tls"
    if raw == "mtls":
        return "mtls"
    return "none"


class AppSettings(BaseModel):
    """Core FastAPI service identity and log level settings."""

    model_config = ConfigDict(strict=True, extra="forbid")

    app_env: str = "local"
    log_level: str = "INFO"
    service_name: str = "jobsautopilot-engine"
    service_version: str = "0.1.0"


class HatchetSettings(BaseModel):
    """Hatchet workflow engine connection settings."""

    model_config = ConfigDict(strict=True, extra="forbid")

    client_token: str = ""
    host_port: str = "localhost:7070"
    tls_strategy: Literal["none", "tls", "mtls"] = "none"
    namespace: str = ""


class StorageSettings(BaseModel):
    """Cloudflare R2 / MinIO S3-compatible object storage settings."""

    model_config = ConfigDict(strict=True, extra="forbid")

    s3_endpoint_url: str | None = None
    r2_account_id: str | None = None
    r2_bucket_name: str = "jobsautopilot-artifacts"
    r2_access_key_id: str = "ja_minio_dev"
    r2_secret_access_key: str = "ja_minio_dev_secret_123"
    signed_url_ttl_seconds: int = Field(default=300, ge=1, le=MAX_SIGNED_URL_TTL_SECONDS)
    max_upload_bytes: int = Field(default=MAX_RESUME_UPLOAD_BYTES, ge=1)
    server_side_encryption: Literal["AES256", "aws:kms"] = "AES256"

    @property
    def resolved_endpoint_url(self) -> str | None:
        """Resolve local MinIO endpoint or Cloudflare R2 account endpoint."""
        if self.s3_endpoint_url:
            return self.s3_endpoint_url
        if self.r2_account_id:
            return f"https://{self.r2_account_id}.r2.cloudflarestorage.com"
        return None

    @property
    def region_name(self) -> str:
        """Return region matching MinIO local dev vs Cloudflare R2 auto."""
        return "us-east-1" if self.s3_endpoint_url else "auto"

    @property
    def addressing_style(self) -> Literal["path", "auto"]:
        """Use path-style addressing for local MinIO endpoints."""
        return "path" if self.s3_endpoint_url else "auto"


class TelemetrySettings(BaseModel):
    """Langfuse OpenTelemetry and PostHog feature-flag configuration."""

    model_config = ConfigDict(strict=True, extra="forbid")

    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"
    posthog_key: str = ""
    posthog_host: str = "https://us.i.posthog.com"
    tracing_enabled: bool = True


class EngineSettings(BaseModel):
    """Aggregate strict configuration loaded once per process or request context."""

    model_config = ConfigDict(strict=True, extra="forbid")

    app: AppSettings
    hatchet: HatchetSettings
    storage: StorageSettings
    telemetry: TelemetrySettings

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> EngineSettings:
        """Load and strictly validate engine settings from environment variables."""
        source = os.environ if env is None else env
        s3_url = source.get("S3_ENDPOINT_URL") or None
        account_id = source.get("R2_ACCOUNT_ID") or None
        return cls(
            app=AppSettings(
                app_env=source.get("APP_ENV", "local"),
                log_level=source.get("LOG_LEVEL", "INFO").upper(),
            ),
            hatchet=HatchetSettings(
                client_token=source.get("HATCHET_CLIENT_TOKEN", ""),
                host_port=source.get("HATCHET_CLIENT_HOST_PORT", "localhost:7070"),
                tls_strategy=_parse_tls_strategy(source.get("HATCHET_CLIENT_TLS_STRATEGY")),
                namespace=source.get("HATCHET_CLIENT_NAMESPACE", ""),
            ),
            storage=StorageSettings(
                s3_endpoint_url=s3_url,
                r2_account_id=account_id,
                r2_bucket_name=source.get("R2_BUCKET_NAME", "jobsautopilot-artifacts"),
                r2_access_key_id=source.get("R2_ACCESS_KEY_ID", "ja_minio_dev"),
                r2_secret_access_key=source.get("R2_SECRET_ACCESS_KEY", "ja_minio_dev_secret_123"),
                signed_url_ttl_seconds=_parse_int(source.get("R2_SIGNED_URL_TTL_SECONDS"), 300),
            ),
            telemetry=TelemetrySettings(
                langfuse_public_key=source.get("LANGFUSE_PUBLIC_KEY", ""),
                langfuse_secret_key=source.get("LANGFUSE_SECRET_KEY", ""),
                langfuse_host=source.get("LANGFUSE_HOST", "https://cloud.langfuse.com"),
                posthog_key=source.get("POSTHOG_API_KEY")
                or source.get("NEXT_PUBLIC_POSTHOG_KEY", ""),
                posthog_host=source.get("NEXT_PUBLIC_POSTHOG_HOST", "https://us.i.posthog.com"),
                tracing_enabled=_parse_bool(source.get("LANGFUSE_TRACING_ENABLED"), True),
            ),
        )
