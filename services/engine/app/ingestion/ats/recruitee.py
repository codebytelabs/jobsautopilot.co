"""Recruitee public offers connector."""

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


async def fetch_recruitee(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch https://{slug}.recruitee.com/api/offers/."""
    result = await client.get(
        board_url("recruitee", slug),
        cache=cache,
        rate_limit_key=rate_limit_key_for("recruitee"),
    )
    if result.status == "not_modified":
        return result, []
    return result, parse_recruitee(result.body)


def parse_recruitee(payload: bytes) -> list[RawJobPosting]:
    """Parse a Recruitee offers payload."""
    root = as_object(json_value(payload))
    rows = as_list(root.get("offers")) if root else None
    if rows is None:
        return []
    return [job for job in (_one_offer(item) for item in rows) if job is not None]


def _one_offer(item: object) -> RawJobPosting | None:
    row = as_object(item)
    if row is None:
        return None
    job_id = id_str(row.get("id"))
    title = text_field(row.get("title"))
    apply_url = text_field(row.get("careers_apply_url")) or text_field(row.get("careers_url"))
    if job_id is None or title is None or apply_url is None:
        return None
    updated = row.get("updated_at")
    if updated is None:
        updated = row.get("published_at")
    return RawJobPosting(
        source="recruitee",
        external_job_id=job_id,
        title=title,
        location=_location(row),
        apply_url=apply_url,
        department=text_field(row.get("department")),
        content_text=html_to_text(text_field(row.get("description")) or ""),
        updated_at=parse_updated_at(updated),
        is_listed=True,
    )


def _location(row: dict[str, object]) -> str:
    direct = text_field(row.get("location"))
    if direct:
        return direct
    parts = [text_field(row.get("city")), text_field(row.get("country"))]
    return ", ".join(part for part in parts if part)
