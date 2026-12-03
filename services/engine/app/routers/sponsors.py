"""Internal sponsor search. The lookup is injected so tests stay offline."""

from __future__ import annotations

from collections.abc import Callable

from fastapi import APIRouter

SearchFn = Callable[[str, str | None], list[dict[str, object]]]


class SponsorSearch:
    """Holds the injected search callable."""

    fn: SearchFn | None = None


def set_sponsor_search(fn: SearchFn | None) -> None:
    """Install the registry search used by the internal route."""
    SponsorSearch.fn = fn


router = APIRouter()


@router.get("/internal/sponsors/search")
def search_sponsors(q: str = "", country: str | None = None) -> dict[str, object]:
    """Search sponsors through the injected lookup. No database here."""
    fn = SponsorSearch.fn
    results = fn(q, country) if fn is not None else []
    return {"q": q, "country": country, "results": results}
