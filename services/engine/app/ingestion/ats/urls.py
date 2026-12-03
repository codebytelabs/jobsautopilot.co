"""Public board URLs and Hatchet rate-limit keys for the seven ATS hosts."""

from __future__ import annotations

import re

import httpx

from app.core.hatchet import ATS_RATE_LIMIT_KEYS, AtsRateLimitKey, resolve_ats_rate_limit_key

_SLUG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$")


def require_slug(slug: str) -> str:
    """Reject slugs that could change the request host or path."""
    if _SLUG_RE.fullmatch(slug) is None:
        raise ValueError("invalid ats slug")
    return slug


def board_url(ats_type: str, slug: str, *, offset: int = 0, limit: int = 100) -> str:
    """Return the public read URL for an employer board."""
    safe = require_slug(slug)
    if ats_type == "greenhouse":
        return f"https://boards-api.greenhouse.io/v1/boards/{safe}/jobs?content=true"
    if ats_type == "lever_us":
        return f"https://api.lever.co/v0/postings/{safe}?mode=json"
    if ats_type == "lever_eu":
        return f"https://api.eu.lever.co/v0/postings/{safe}?mode=json"
    if ats_type == "ashby":
        return f"https://api.ashbyhq.com/posting-api/job-board/{safe}?includeCompensation=true"
    if ats_type == "smartrecruiters":
        return _smartrecruiters_url(safe, offset, limit)
    if ats_type == "personio":
        return f"https://{safe}.jobs.personio.com/xml"
    if ats_type == "recruitee":
        return f"https://{safe}.recruitee.com/api/offers/"
    if ats_type == "workable":
        return f"https://apply.workable.com/api/v1/widget/accounts/{safe}?details=true"
    raise ValueError(f"unsupported ats_type: {ats_type}")


def _smartrecruiters_url(slug: str, offset: int, limit: int) -> str:
    if offset < 0 or limit < 1:
        raise ValueError("invalid smartrecruiters page")
    base = f"https://api.smartrecruiters.com/v1/companies/{slug}/postings"
    return f"{base}?offset={offset}&limit={limit}"


def personio_de_url(slug: str) -> str:
    """German-host fallback for a Personio XML feed."""
    safe = require_slug(slug)
    return f"https://{safe}.jobs.personio.de/xml?language=en"


def greenhouse_questions_url(slug: str, job_id: str) -> str:
    """Per-job Greenhouse form schema URL."""
    safe_slug = require_slug(slug)
    safe_job = require_slug(job_id)
    base = f"https://boards-api.greenhouse.io/v1/boards/{safe_slug}/jobs/{safe_job}"
    return f"{base}?questions=true"


def board_host(ats_type: str, slug: str) -> str:
    """Hostname of the public board URL."""
    host = httpx.URL(board_url(ats_type, slug)).host
    if not host:
        raise ValueError("missing ats host")
    return host


def rate_limit_key_for(ats_type: str) -> AtsRateLimitKey:
    """Map an ats_type to a key in ATS_RATE_LIMIT_KEYS."""
    key = resolve_ats_rate_limit_key(board_host(ats_type, "board"))
    if key is None or key not in ATS_RATE_LIMIT_KEYS:
        raise ValueError(f"no rate limit for {ats_type}")
    return key
