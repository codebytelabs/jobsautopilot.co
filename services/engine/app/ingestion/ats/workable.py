"""Workable public widget connector."""

from __future__ import annotations

from app.ingestion.ats.base import AtsHttpClient
from app.ingestion.ats.coerce import (
    as_list,
    as_object,
    html_to_text,
    json_value,
    parse_updated_at,
    text_field,
)
from app.ingestion.ats.models import ConditionalCache, FetchResult, RawJobPosting
from app.ingestion.ats.urls import board_url, rate_limit_key_for


async def fetch_workable(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch the Workable widget account payload with details=true."""
    result = await client.get(
        board_url("workable", slug), cache=cache, rate_limit_key=rate_limit_key_for("workable")
    )
    if result.status == "not_modified":
        return result, []
    return result, parse_workable(result.body)


def parse_workable(payload: bytes) -> list[RawJobPosting]:
    """Parse a Workable widget jobs array."""
    root = as_object(json_value(payload))
    rows = as_list(root.get("jobs")) if root else None
    if rows is None:
        return []
    return [job for job in (_one_job(item) for item in rows) if job is not None]


def _one_job(item: object) -> RawJobPosting | None:
    row = as_object(item)
    if row is None:
        return None
    job_id = text_field(row.get("shortcode")) or text_field(row.get("code"))
    title = text_field(row.get("title"))
    apply_url = text_field(row.get("application_url")) or text_field(row.get("url"))
    if job_id is None or title is None or apply_url is None:
        return None
    return RawJobPosting(
        source="workable",
        external_job_id=job_id,
        title=title,
        location=_location(row.get("location")),
        apply_url=apply_url,
        department=text_field(row.get("department")),
        content_text=html_to_text(text_field(row.get("description")) or ""),
        updated_at=parse_updated_at(row.get("created_at")),
        is_listed=True,
    )


def _location(value: object) -> str:
    direct = text_field(value)
    if direct:
        return direct
    row = as_object(value)
    if row is None:
        return ""
    parts = [text_field(row.get(key)) for key in ("city", "region", "country")]
    return ", ".join(part for part in parts if part)
