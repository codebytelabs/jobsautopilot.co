"""Lever public board connector for the US and EU hosts."""

from __future__ import annotations

from typing import Literal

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

LeverRegion = Literal["lever_us", "lever_eu"]


def choose_lever_region(*, us_status: int, eu_status: int) -> LeverRegion | None:
    """Probe US first, then the EU host, when onboarding a Lever board."""
    if us_status == 200:
        return "lever_us"
    if eu_status == 200:
        return "lever_eu"
    return None


async def fetch_lever(
    client: AtsHttpClient,
    slug: str,
    *,
    region: LeverRegion,
    cache: ConditionalCache | None = None,
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch a Lever board from the US or EU host."""
    result = await client.get(
        board_url(region, slug), cache=cache, rate_limit_key=rate_limit_key_for(region)
    )
    if result.status == "not_modified":
        return result, []
    return result, parse_lever(result.body, source=region)


async def fetch_lever_us(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch https://api.lever.co/v0/postings/{slug}?mode=json."""
    return await fetch_lever(client, slug, region="lever_us", cache=cache)


async def fetch_lever_eu(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch https://api.eu.lever.co/v0/postings/{slug}?mode=json."""
    return await fetch_lever(client, slug, region="lever_eu", cache=cache)


def parse_lever(payload: bytes, *, source: str) -> list[RawJobPosting]:
    """Parse a Lever postings array."""
    rows = as_list(json_value(payload))
    if rows is None:
        return []
    return [job for job in (_one_lever(item, source) for item in rows) if job is not None]


def _one_lever(item: object, source: str) -> RawJobPosting | None:
    row = as_object(item)
    if row is None:
        return None
    job_id = id_str(row.get("id"))
    title = text_field(row.get("text"))
    apply_url = text_field(row.get("applyUrl")) or text_field(row.get("hostedUrl"))
    if job_id is None or title is None or apply_url is None:
        return None
    return RawJobPosting(
        source=source,
        external_job_id=job_id,
        title=title,
        location=_category(row, "location") or "",
        apply_url=apply_url,
        department=_category(row, "department"),
        content_text=_lever_content(row),
        updated_at=parse_updated_at(row.get("updatedAt")),
        is_listed=True,
    )


def _category(row: dict[str, object], key: str) -> str | None:
    categories = as_object(row.get("categories"))
    if categories is None:
        return None
    return text_field(categories.get(key))


def _lever_content(row: dict[str, object]) -> str:
    plain = text_field(row.get("descriptionPlain"))
    if plain is not None:
        return plain
    return html_to_text(text_field(row.get("description")) or "")
