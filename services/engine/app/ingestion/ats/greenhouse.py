"""Greenhouse public board connector."""

from __future__ import annotations

from app.ingestion.ats.base import AtsHttpClient
from app.ingestion.ats.coerce import (
    as_list,
    as_object,
    html_to_text,
    id_str,
    json_value,
    parse_updated_at,
    text_field,
)
from app.ingestion.ats.models import ConditionalCache, FetchResult, RawJobPosting
from app.ingestion.ats.urls import board_url, rate_limit_key_for


async def fetch_greenhouse(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch a Greenhouse board. 304 yields an empty posting list."""
    result = await client.get(
        board_url("greenhouse", slug),
        cache=cache,
        rate_limit_key=rate_limit_key_for("greenhouse"),
    )
    if result.status == "not_modified":
        return result, []
    return result, parse_greenhouse(result.body)


def parse_greenhouse(payload: bytes) -> list[RawJobPosting]:
    """Parse a Greenhouse jobs payload, including content HTML as text."""
    root = as_object(json_value(payload))
    rows = as_list(root.get("jobs")) if root else None
    if rows is None:
        return []
    return [job for job in (_one_greenhouse(item) for item in rows) if job is not None]


def parse_greenhouse_questions(payload: bytes) -> list[str]:
    """Return question labels from a per-job questions payload."""
    root = as_object(json_value(payload))
    rows = as_list(root.get("questions")) if root else None
    if rows is None:
        return []
    labels: list[str] = []
    for item in rows:
        row = as_object(item)
        label = text_field(row.get("label")) if row else None
        if label:
            labels.append(label)
    return labels


def _one_greenhouse(item: object) -> RawJobPosting | None:
    row = as_object(item)
    if row is None:
        return None
    job_id = id_str(row.get("id"))
    title = text_field(row.get("title"))
    apply_url = text_field(row.get("absolute_url"))
    if job_id is None or title is None or apply_url is None:
        return None
    return RawJobPosting(
        source="greenhouse",
        external_job_id=job_id,
        title=title,
        location=_location_name(row.get("location")),
        apply_url=apply_url,
        department=_first_department(row.get("departments")),
        content_text=html_to_text(text_field(row.get("content")) or ""),
        updated_at=parse_updated_at(row.get("updated_at")),
        is_listed=True,
    )


def _location_name(value: object) -> str:
    row = as_object(value)
    if row is None:
        return ""
    return text_field(row.get("name")) or ""


def _first_department(value: object) -> str | None:
    rows = as_list(value)
    if not rows:
        return None
    first = as_object(rows[0])
    if first is None:
        return None
    return text_field(first.get("name"))
