"""Personio XML connector. Feeds are parsed only with defusedxml."""

from __future__ import annotations

from defusedxml import ElementTree as DefusedET  # type: ignore[import-untyped]
from defusedxml.common import DefusedXmlException  # type: ignore[import-untyped]

from app.ingestion.ats.base import AtsHttpClient, AtsHttpError
from app.ingestion.ats.coerce import html_to_text, parse_updated_at, text_field
from app.ingestion.ats.models import ConditionalCache, FetchResult, RawJobPosting
from app.ingestion.ats.urls import board_url, personio_de_url, rate_limit_key_for, require_slug


async def fetch_personio(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None = None
) -> tuple[FetchResult, list[RawJobPosting]]:
    """Fetch the .com XML feed, then the .de feed on 404 or 410."""
    result = await _get_feed(client, slug, cache)
    if result.status == "not_modified":
        return result, []
    return result, load_personio_jobs(result.body, slug=slug)


def parse_personio_xml(payload: bytes, *, slug: str) -> list[RawJobPosting]:
    """Parse Personio XML. Unsafe entity payloads raise DefusedXmlException."""
    require_slug(slug)
    root = DefusedET.fromstring(payload)
    jobs: list[RawJobPosting] = []
    for node in root.findall("position"):
        job = _one_position(node, slug)
        if job is not None:
            jobs.append(job)
    return jobs


def load_personio_jobs(payload: bytes, *, slug: str) -> list[RawJobPosting]:
    """Return zero jobs when defusedxml rejects an unsafe payload."""
    try:
        return parse_personio_xml(payload, slug=slug)
    except DefusedXmlException:
        return []


async def _get_feed(
    client: AtsHttpClient, slug: str, cache: ConditionalCache | None
) -> FetchResult:
    key = rate_limit_key_for("personio")
    try:
        return await client.get(board_url("personio", slug), cache=cache, rate_limit_key=key)
    except AtsHttpError as exc:
        if exc.status_code not in (404, 410):
            raise
    return await client.get(personio_de_url(slug), cache=cache, rate_limit_key=key)


def _one_position(node: object, slug: str) -> RawJobPosting | None:
    job_id = _node_text(node, "id")
    title = _node_text(node, "name")
    if not job_id or not title:
        return None
    return RawJobPosting(
        source="personio",
        external_job_id=job_id,
        title=title,
        location=_node_text(node, "office"),
        apply_url=f"https://{slug}.jobs.personio.com/job/{job_id}",
        department=text_field(_node_text(node, "department")),
        content_text=_descriptions(node),
        updated_at=parse_updated_at(_node_text(node, "createdAt")),
        is_listed=True,
    )


def _descriptions(node: object) -> str:
    chunks: list[str] = []
    for value in _children(node, "jobDescriptions/jobDescription/value"):
        text = getattr(value, "text", None)
        if isinstance(text, str) and text.strip():
            chunks.append(html_to_text(text))
    return "\n".join(chunks)


def _node_text(node: object, path: str) -> str:
    finder = getattr(node, "findtext", None)
    if not callable(finder):
        return ""
    found = finder(path)
    if not isinstance(found, str):
        return ""
    return found.strip()


def _children(node: object, path: str) -> list[object]:
    finder = getattr(node, "findall", None)
    if not callable(finder):
        return []
    found = finder(path)
    if isinstance(found, list):
        return list(found)
    return []
