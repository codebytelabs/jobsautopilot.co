"""SmartRecruiters public postings connector."""

from __future__ import annotations

from dataclasses import dataclass, field

from app.ingestion.ats.base import AtsHttpClient, AtsHttpError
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

_PAGE_LIMIT = 100
_MAX_PAGES = 50


@dataclass
class SmartRecruitersPage:
    """One offset page and the reported total."""

    jobs: list[RawJobPosting]
    total_found: int


@dataclass
class _PageState:
    jobs: list[RawJobPosting] = field(default_factory=list)
    offset: int = 0


async def fetch_smartrecruiters(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Walk offset/limit pages. A 304 on the first page returns not_modified."""
    state = _PageState()
    result: FetchResult | None = None
    for index in range(_MAX_PAGES):
        page_cache = cache if index == 0 else None
        result = await _get_page(client, slug, state.offset, page_cache)
        if result.status == "not_modified" or _absorb(result.body, slug, state):
            return _finish(result, state)
    if result is None:
        raise AtsHttpError(0, board_url("smartrecruiters", slug))
    return result, state.jobs


def parse_smartrecruiters(payload: bytes, *, slug: str) -> SmartRecruitersPage:
    """Parse one SmartRecruiters postings page."""
    root = as_object(json_value(payload)) or {}
    rows = as_list(root.get("content")) or []
    jobs = [job for job in (_one_posting(item, slug) for item in rows) if job is not None]
    return SmartRecruitersPage(jobs, _total_found(root.get("totalFound"), len(rows)))


def _finish(result: FetchResult, state: _PageState) -> tuple[FetchResult, list[RawJobPosting]]:
    if result.status == "not_modified":
        return result, []
    return result, state.jobs


def _absorb(body: bytes, slug: str, state: _PageState) -> bool:
    parsed = parse_smartrecruiters(body, slug=slug)
    state.jobs.extend(parsed.jobs)
    state.offset += _PAGE_LIMIT
    return not parsed.jobs or len(state.jobs) >= parsed.total_found


async def _get_page(
    client: AtsHttpClient, slug: str, offset: int, cache: ConditionalCache | None
) -> FetchResult:
    url = board_url("smartrecruiters", slug, offset=offset, limit=_PAGE_LIMIT)
    key = rate_limit_key_for("smartrecruiters")
    return await client.get(url, cache=cache, rate_limit_key=key)


def _one_posting(item: object, slug: str) -> RawJobPosting | None:
    row = as_object(item)
    if row is None:
        return None
    job_id = id_str(row.get("id"))
    title = text_field(row.get("name"))
    if job_id is None or title is None:
        return None
    return RawJobPosting(
        source="smartrecruiters",
        external_job_id=job_id,
        title=title,
        location=_location(row.get("location")),
        apply_url=text_field(row.get("ref")) or _fallback_url(slug, job_id),
        department=_department(row.get("department")),
        content_text=_job_ad_text(row.get("jobAd")),
        updated_at=parse_updated_at(row.get("releasedDate")),
        is_listed=True,
    )


def _fallback_url(slug: str, job_id: str) -> str:
    return f"https://jobs.smartrecruiters.com/{slug}/{job_id}"


def _total_found(value: object, fallback: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        return fallback
    return value


def _location(value: object) -> str:
    row = as_object(value)
    if row is None:
        return ""
    full = text_field(row.get("fullLocation"))
    if full:
        return full
    parts = [text_field(row.get(key)) for key in ("city", "region", "country")]
    return ", ".join(part for part in parts if part)


def _department(value: object) -> str | None:
    row = as_object(value)
    if row is None:
        return text_field(value)
    return text_field(row.get("label"))


def _job_ad_text(value: object) -> str:
    ad = as_object(value)
    if ad is None:
        return ""
    sections = as_list(ad.get("sections"))
    if sections is None:
        return html_to_text(text_field(ad.get("text")) or "")
    chunks = [_section_text(section) for section in sections]
    return "\n".join(chunk for chunk in chunks if chunk)


def _section_text(value: object) -> str:
    row = as_object(value)
    if row is None:
        return ""
    return html_to_text(text_field(row.get("text")) or "")
