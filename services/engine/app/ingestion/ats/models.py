"""Shared ATS posting and employer-seed models."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

AtsBoardType = Literal[
    "greenhouse",
    "lever_us",
    "lever_eu",
    "ashby",
    "smartrecruiters",
    "personio",
    "recruitee",
    "workable",
]
ATS_BOARD_TYPES: tuple[AtsBoardType, ...] = (
    "greenhouse",
    "lever_us",
    "lever_eu",
    "ashby",
    "smartrecruiters",
    "personio",
    "recruitee",
    "workable",
)


class RawJobPosting(BaseModel):
    """Canonical posting returned by every keyless ATS connector."""

    model_config = ConfigDict(extra="forbid")
    source: str = Field(min_length=1)
    external_job_id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    location: str
    apply_url: str = Field(min_length=1)
    department: str | None = None
    content_text: str
    updated_at: datetime | None = None
    is_listed: bool


class ConditionalCache(BaseModel):
    """Validators sent as If-None-Match and If-Modified-Since."""

    model_config = ConfigDict(extra="forbid")
    etag: str | None = None
    last_modified: str | None = None


class FetchResult(BaseModel):
    """One conditional GET. status is not_modified when the server returns 304."""

    model_config = ConfigDict(extra="forbid")
    status: Literal["ok", "not_modified"]
    body: bytes = b""
    etag: str | None = None
    last_modified: str | None = None
    rate_limit_key: str


class EmployerSeed(BaseModel):
    """Seed row whose ats_type and ats_slug match tracked_employers."""

    model_config = ConfigDict(extra="forbid", strict=True)
    brand_name: str = Field(min_length=1)
    normalized_name: str = Field(min_length=1)
    domain: str = Field(min_length=1)
    hq_country: str = Field(pattern=r"^[A-Z]{2}$")
    ats_type: AtsBoardType
    ats_slug: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$")
