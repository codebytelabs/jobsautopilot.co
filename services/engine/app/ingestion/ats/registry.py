"""Dispatch from ats_type to a keyless board fetcher."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from app.ingestion.ats.ashby import fetch_ashby
from app.ingestion.ats.base import AtsHttpClient
from app.ingestion.ats.greenhouse import fetch_greenhouse
from app.ingestion.ats.lever import fetch_lever_eu, fetch_lever_us
from app.ingestion.ats.models import ConditionalCache, FetchResult, RawJobPosting
from app.ingestion.ats.personio import fetch_personio
from app.ingestion.ats.recruitee import fetch_recruitee
from app.ingestion.ats.smartrecruiters import fetch_smartrecruiters
from app.ingestion.ats.workable import fetch_workable

Fetcher = Callable[
    [AtsHttpClient, str, ConditionalCache | None],
    Awaitable[tuple[FetchResult, list[RawJobPosting]]],
]

FETCHERS: dict[str, Fetcher] = {
    "greenhouse": fetch_greenhouse,
    "lever_us": fetch_lever_us,
    "lever_eu": fetch_lever_eu,
    "ashby": fetch_ashby,
    "smartrecruiters": fetch_smartrecruiters,
    "personio": fetch_personio,
    "recruitee": fetch_recruitee,
    "workable": fetch_workable,
}


def fetcher_for(ats_type: str) -> Fetcher:
    """Return the connector for a tracked_employers.ats_type value."""
    fetcher = FETCHERS.get(ats_type)
    if fetcher is None:
        raise ValueError(f"unsupported ats_type: {ats_type}")
    return fetcher


async def fetch_board(
    client: AtsHttpClient,
    ats_type: str,
    slug: str,
    cache: ConditionalCache | None = None,
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch one employer board through the connector for ats_type."""
    return await fetcher_for(ats_type)(client, slug, cache)
