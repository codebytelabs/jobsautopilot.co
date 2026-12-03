"""Ashby public job-board connector."""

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


async def fetch_ashby(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch an Ashby board and drop postings that are not listed."""
    result = await client.get(
        board_url("ashby", slug), cache=cache, rate_limit_key=rate_limit_key_for("ashby")
    )
    if result.status == "not_modified":
        return result, []
    return result, parse_ashby(result.body)


def parse_ashby(payload: bytes) -> list[RawJobPosting]:
    """Parse an Ashby board. isListed false is skipped."""
    root = as_object(json_value(payload))
    rows = as_list(root.get("jobs")) if root else None
    if rows is None:
        return []
    return [job for job in (_one_ashby(item) for item in rows) if job is not None]


def _one_ashby(item: object) -> RawJobPosting | None:
    row = as_object(item)
    if row is None or row.get("isListed") is False:
        return None
    job_id = id_str(row.get("id"))
    title = text_field(row.get("title"))
    apply_url = text_field(row.get("applyUrl")) or text_field(row.get("jobUrl"))
    if job_id is None or title is None or apply_url is None:
        return None
    return RawJobPosting(
        source="ashby",
        external_job_id=job_id,
        title=title,
        location=text_field(row.get("location")) or "",
        apply_url=apply_url,
        department=text_field(row.get("department")),
        content_text=_ashby_content(row),
        updated_at=parse_updated_at(row.get("publishedAt")),
        is_listed=True,
    )


def _ashby_content(row: dict[str, object]) -> str:
    plain = text_field(row.get("descriptionPlain"))
    html_body = text_field(row.get("descriptionHtml")) or ""
    body = plain if plain is not None else html_to_text(html_body)
    extra = compensation_text(row.get("compensation"))
    if not extra:
        return body
    return f"{body}\n{extra}".strip()


def compensation_text(value: object) -> str:
    """Read compensation.summaryComponents into a single text block."""
    comp = as_object(value)
    parts = as_list(comp.get("summaryComponents")) if comp else None
    if parts is None:
        return ""
    lines = [_component_line(part) for part in parts]
    return "\n".join(line for line in lines if line)


def _component_line(value: object) -> str:
    if isinstance(value, str):
        return value.strip()
    row = as_object(value)
    if row is None:
        return ""
    bits = [
        text_field(row.get("compensationType")),
        text_field(row.get("interval")),
        text_field(row.get("currencyCode")),
        _number(row.get("minValue")),
        _number(row.get("maxValue")),
    ]
    return " ".join(bit for bit in bits if bit)


def _number(value: object) -> str | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        return str(value)
    return text_field(value)
