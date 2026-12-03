"""Offline tests for keyless ATS connectors, the seed loader, and poll planning."""

from __future__ import annotations

import asyncio
import csv
import importlib.util
import time
import uuid
from collections.abc import Coroutine
from pathlib import Path
from typing import Protocol, cast

import httpx
import pytest
from defusedxml.common import DefusedXmlException  # type: ignore[import-untyped]

from app.core.hatchet import (
    ATS_RATE_LIMIT_DEFAULTS,
    ATS_RATE_LIMIT_KEYS,
    JobIngestedEvent,
    validate_event_payload,
)
from app.ingestion.ats.ashby import parse_ashby
from app.ingestion.ats.base import (
    USER_AGENT,
    AtsHttpClient,
    AtsHttpError,
    CircuitBreaker,
    CircuitOpenError,
    backoff_delay_seconds,
)
from app.ingestion.ats.greenhouse import parse_greenhouse, parse_greenhouse_questions
from app.ingestion.ats.lever import choose_lever_region, parse_lever
from app.ingestion.ats.models import (
    ATS_BOARD_TYPES,
    ConditionalCache,
    EmployerSeed,
    FetchResult,
    RawJobPosting,
)
from app.ingestion.ats.personio import load_personio_jobs, parse_personio_xml
from app.ingestion.ats.recruitee import parse_recruitee
from app.ingestion.ats.registry import fetch_board
from app.ingestion.ats.smartrecruiters import parse_smartrecruiters
from app.ingestion.ats.urls import (
    board_url,
    greenhouse_questions_url,
    personio_de_url,
    rate_limit_key_for,
)
from app.ingestion.ats.workable import parse_workable
from app.workers.ats_poller import POLL_INTERVAL_HOURS, plan_poll

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "ats"
SEED_DIR = Path(__file__).resolve().parents[1] / "data" / "employer_seeds"
_LOADER: _SeedModule | None = None


class _SeedModule(Protocol):
    CSV_COLUMNS: tuple[str, ...]

    def load_employer_seeds(self, path: Path) -> list[EmployerSeed]: ...

    def load_initial_seeds(self) -> list[EmployerSeed]: ...

FETCH_CASES = [
    ("greenhouse", "stripe", "greenhouse.json", "Ledger Engineer", "ats:greenhouse"),
    ("lever_us", "spotify", "lever.json", "Platform Engineer", "ats:lever"),
    ("lever_eu", "spotify", "lever.json", "Platform Engineer", "ats:lever"),
    ("ashby", "openai", "ashby.json", "Product Engineer", "ats:ashby"),
    ("smartrecruiters", "visa", "smartrecruiters.json", "Support Engineer", "ats:smartrecruiters"),
    ("personio", "acme", "personio.xml", "Backend Engineer", "ats:personio"),
    ("recruitee", "acme", "recruitee.json", "Data Engineer", "ats:recruitee"),
    ("workable", "acme", "workable.json", "Account Executive", "ats:workable"),
]


class ScriptedTransport:
    """Pop recorded responses. No socket is opened."""

    def __init__(self, responses: list[httpx.Response]) -> None:
        self._responses = responses
        self.calls: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.calls.append(request)
        if not self._responses:
            raise AssertionError(f"unexpected {request.method} {request.url}")
        return self._responses.pop(0)


def _run[T](coro: Coroutine[object, object, T]) -> T:
    return asyncio.run(coro)


def _fixture(name: str) -> bytes:
    return (FIXTURES / name).read_bytes()


def _forbid_sleep(monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(*_args: object, **_kwargs: object) -> None:
        raise AssertionError("slept")

    monkeypatch.setattr(time, "sleep", boom)
    monkeypatch.setattr(asyncio, "sleep", boom)


def _loader() -> _SeedModule:
    global _LOADER
    if _LOADER is not None:
        return _LOADER
    spec = importlib.util.spec_from_file_location(
        "ja_employer_seed_loader", SEED_DIR / "seed_loader.py"
    )
    if spec is None or spec.loader is None:
        raise ImportError("seed_loader")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    typed = cast(_SeedModule, module)
    _LOADER = typed
    return typed


def _load_seeds(path: Path) -> list[EmployerSeed]:
    loaded = _loader().load_employer_seeds(path)
    if not isinstance(loaded, list) or not all(isinstance(item, EmployerSeed) for item in loaded):
        raise TypeError("seed loader did not return employer rows")
    return loaded


def _stripe() -> EmployerSeed:
    return EmployerSeed(
        brand_name="Stripe",
        normalized_name="stripe",
        domain="stripe.com",
        hq_country="US",
        ats_type="greenhouse",
        ats_slug="stripe",
    )


def _event_payload(event: JobIngestedEvent) -> dict[str, object]:
    payload: dict[str, object] = {}
    for key, value in event.model_dump().items():
        payload[str(key)] = cast(object, value)
    return payload


def test_backoff_delay_is_pure_and_capped() -> None:
    assert backoff_delay_seconds(0) == 0.5
    assert backoff_delay_seconds(1) == 1.0
    assert backoff_delay_seconds(2) == 2.0
    assert backoff_delay_seconds(10) == 30.0
    with pytest.raises(ValueError):
        backoff_delay_seconds(-1)


def test_client_requires_injected_http_client() -> None:
    with pytest.raises(ValueError):
        AtsHttpClient()


def test_rate_limit_keys_come_from_hatchet_defaults() -> None:
    seen = {rate_limit_key_for(ats_type) for ats_type in ATS_BOARD_TYPES}
    assert seen == set(ATS_RATE_LIMIT_KEYS)
    for key in seen:
        assert key in ATS_RATE_LIMIT_DEFAULTS


def test_board_urls_match_public_endpoints() -> None:
    assert board_url("greenhouse", "stripe").endswith("/boards/stripe/jobs?content=true")
    assert board_url("lever_us", "spotify") == "https://api.lever.co/v0/postings/spotify?mode=json"
    assert board_url("lever_eu", "spotify") == "https://api.eu.lever.co/v0/postings/spotify?mode=json"
    assert "includeCompensation=true" in board_url("ashby", "openai")
    assert board_url("smartrecruiters", "visa") == (
        "https://api.smartrecruiters.com/v1/companies/visa/postings?offset=0&limit=100"
    )
    assert board_url("personio", "acme") == "https://acme.jobs.personio.com/xml"
    assert board_url("recruitee", "acme") == "https://acme.recruitee.com/api/offers/"
    assert board_url("workable", "acme").endswith("/accounts/acme?details=true")
    assert greenhouse_questions_url("stripe", "101").endswith("/jobs/101?questions=true")


def test_unknown_rate_limit_key_does_not_call_transport() -> None:
    script = ScriptedTransport([])

    async def scenario() -> None:
        client = AtsHttpClient(transport=httpx.MockTransport(script))
        try:
            with pytest.raises(ValueError):
                await client.get("https://boards-api.greenhouse.io/v1", rate_limit_key="ats:nope")
        finally:
            await client.aclose()

    _run(scenario())
    assert script.calls == []


def test_retries_record_backoff_without_sleeping(monkeypatch: pytest.MonkeyPatch) -> None:
    _forbid_sleep(monkeypatch)
    delays: list[float] = []

    async def spy(delay: float) -> None:
        delays.append(delay)

    breaker = CircuitBreaker(failure_threshold=5)
    script = ScriptedTransport([httpx.Response(503), httpx.Response(503), httpx.Response(503)])
    url = "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true"

    async def scenario() -> None:
        client = AtsHttpClient(
            transport=httpx.MockTransport(script), breaker=breaker, max_attempts=3, sleeper=spy
        )
        try:
            with pytest.raises(AtsHttpError):
                await client.get(url, rate_limit_key="ats:greenhouse")
        finally:
            await client.aclose()

    _run(scenario())
    assert delays == [backoff_delay_seconds(0), backoff_delay_seconds(1)]
    assert len(script.calls) == 3
    assert breaker.failures("boards-api.greenhouse.io") == 3
    assert breaker.failures("api.lever.co") == 0


def test_circuit_opens_per_host() -> None:
    breaker = CircuitBreaker(failure_threshold=1)
    script = ScriptedTransport([httpx.Response(429), httpx.Response(200, content=b"{}")])
    lever = "https://api.lever.co/v0/postings/spotify?mode=json"
    greenhouse = "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true"

    async def scenario() -> None:
        client = AtsHttpClient(
            transport=httpx.MockTransport(script), breaker=breaker, max_attempts=2
        )
        try:
            with pytest.raises(CircuitOpenError):
                await client.get(lever, rate_limit_key="ats:lever")
            opened = await client.get(greenhouse, rate_limit_key="ats:greenhouse")
            assert opened.status == "ok"
            with pytest.raises(CircuitOpenError):
                await client.get(lever, rate_limit_key="ats:lever")
        finally:
            await client.aclose()

    _run(scenario())
    assert breaker.is_open("api.lever.co")
    assert not breaker.is_open("boards-api.greenhouse.io")
    assert len(script.calls) == 2


def test_not_found_does_not_open_circuit() -> None:
    breaker = CircuitBreaker(failure_threshold=1)
    script = ScriptedTransport([httpx.Response(404)])

    async def scenario() -> None:
        client = AtsHttpClient(
            transport=httpx.MockTransport(script), breaker=breaker, max_attempts=3
        )
        try:
            with pytest.raises(AtsHttpError) as caught:
                await client.get(
                    "https://api.ashbyhq.com/posting-api/job-board/missing",
                    rate_limit_key="ats:ashby",
                )
            assert caught.value.status_code == 404
        finally:
            await client.aclose()

    _run(scenario())
    assert breaker.failures("api.ashbyhq.com") == 0
    assert len(script.calls) == 1


def test_injected_client_sends_validators_and_stays_open() -> None:
    script = ScriptedTransport(
        [httpx.Response(304, headers={"ETag": '"abc"'}), httpx.Response(304)]
    )
    url = "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true"

    async def scenario() -> FetchResult:
        async with httpx.AsyncClient(transport=httpx.MockTransport(script)) as raw:
            wrapped = AtsHttpClient(raw)
            result = await wrapped.get(
                url, cache=ConditionalCache(etag='"abc"'), rate_limit_key="ats:greenhouse"
            )
            await wrapped.aclose()
            still_open = await raw.get(url)
            assert still_open.status_code == 304
            return result

    result = _run(scenario())
    assert result.status == "not_modified"
    assert result.body == b""
    assert script.calls[0].headers["user-agent"] == USER_AGENT
    assert script.calls[0].headers["if-none-match"] == '"abc"'


def test_conditional_get_304_returns_not_modified(monkeypatch: pytest.MonkeyPatch) -> None:
    _forbid_sleep(monkeypatch)
    body = _fixture("greenhouse.json")
    headers = {"ETag": '"v1"', "Last-Modified": "Tue, 01 Jan 2026 00:00:00 GMT"}
    script = ScriptedTransport([
        httpx.Response(200, content=body, headers=headers),
        httpx.Response(304, headers={"ETag": '"v1"'}),
    ])

    async def scenario() -> FetchResult:
        client = AtsHttpClient(transport=httpx.MockTransport(script))
        try:
            first, jobs = await fetch_board(client, "greenhouse", "stripe")
            cache = ConditionalCache(etag=first.etag, last_modified=first.last_modified)
            second, again = await fetch_board(client, "greenhouse", "stripe", cache)
        finally:
            await client.aclose()
        assert jobs[0].title == "Ledger Engineer"
        assert again == []
        return second

    second = _run(scenario())
    assert second.status == "not_modified"
    sent = script.calls[1].headers
    assert sent["user-agent"] == USER_AGENT
    assert sent["if-none-match"] == '"v1"'
    assert sent["if-modified-since"] == "Tue, 01 Jan 2026 00:00:00 GMT"


@pytest.mark.parametrize(("ats_type", "slug", "name", "title", "rate_key"), FETCH_CASES)
def test_fetch_uses_fixture_transport(
    ats_type: str, slug: str, name: str, title: str, rate_key: str
) -> None:
    script = ScriptedTransport([httpx.Response(200, content=_fixture(name))])

    async def scenario() -> tuple[FetchResult, list[RawJobPosting]]:
        client = AtsHttpClient(transport=httpx.MockTransport(script))
        try:
            return await fetch_board(client, ats_type, slug)
        finally:
            await client.aclose()

    result, jobs = _run(scenario())
    assert result.status == "ok"
    assert result.rate_limit_key == rate_key
    assert result.rate_limit_key in ATS_RATE_LIMIT_KEYS
    assert jobs[0].title == title
    assert jobs[0].source == ats_type
    assert script.calls[0].headers["user-agent"] == USER_AGENT
    assert str(script.calls[0].url) == board_url(ats_type, slug)


def test_greenhouse_parser_reads_content_and_department() -> None:
    jobs = parse_greenhouse(_fixture("greenhouse.json"))
    assert [job.external_job_id for job in jobs] == ["101", "102"]
    assert jobs[0].location == "Singapore"
    assert jobs[0].department == "Engineering"
    assert jobs[0].content_text == "Build the ledger."
    assert jobs[0].updated_at is not None and jobs[0].updated_at.year == 2026
    assert jobs[1].department is None
    assert jobs[0].is_listed is True
    labels = parse_greenhouse_questions(_fixture("greenhouse_questions.json"))
    assert labels == ["Work authorization"]


def test_lever_parser_and_region_probe() -> None:
    jobs = parse_lever(_fixture("lever.json"), source="lever_us")
    assert jobs[0].department == "Platform"
    assert jobs[0].location == "London"
    assert jobs[0].content_text == "Keep the stream up."
    assert jobs[0].updated_at is not None and jobs[0].updated_at.year == 2023
    assert choose_lever_region(us_status=200, eu_status=200) == "lever_us"
    assert choose_lever_region(us_status=404, eu_status=200) == "lever_eu"
    assert choose_lever_region(us_status=500, eu_status=404) is None


def test_ashby_skips_unlisted_and_reads_compensation() -> None:
    jobs = parse_ashby(_fixture("ashby.json"))
    assert [job.external_job_id for job in jobs] == ["ash-1"]
    assert jobs[0].is_listed is True
    assert "Salary" in jobs[0].content_text
    assert "USD" in jobs[0].content_text
    assert "180000" in jobs[0].content_text
    assert "240000" in jobs[0].content_text
    assert parse_ashby(b"{}") == []


def test_smartrecruiters_paginates_and_reads_job_ad() -> None:
    pages = {
        "0": _fixture("smartrecruiters_page1.json"),
        "100": _fixture("smartrecruiters_page2.json"),
    }
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        assert request.url.params["limit"] == "100"
        return httpx.Response(200, content=pages[request.url.params["offset"]])

    async def scenario() -> list[RawJobPosting]:
        client = AtsHttpClient(transport=httpx.MockTransport(handler))
        try:
            _result, jobs = await fetch_board(client, "smartrecruiters", "visa")
        finally:
            await client.aclose()
        return jobs

    jobs = _run(scenario())
    assert [job.external_job_id for job in jobs] == ["sr-1", "sr-2"]
    assert "Help customers." in jobs[0].content_text
    assert jobs[1].location == "Austin, TX, USA"
    assert len(calls) == 2
    page = parse_smartrecruiters(_fixture("smartrecruiters.json"), slug="visa")
    assert page.total_found == 1


def test_personio_xxe_raises_and_returns_zero_jobs() -> None:
    payload = _fixture("personio_xxe.xml")
    with pytest.raises(DefusedXmlException):
        parse_personio_xml(payload, slug="acme")
    assert load_personio_jobs(payload, slug="acme") == []

    script = ScriptedTransport([httpx.Response(200, content=payload)])

    async def scenario() -> list[RawJobPosting]:
        client = AtsHttpClient(transport=httpx.MockTransport(script))
        try:
            _result, jobs = await fetch_board(client, "personio", "acme")
        finally:
            await client.aclose()
        return jobs

    assert _run(scenario()) == []


def test_personio_parser_and_de_fallback() -> None:
    jobs = load_personio_jobs(_fixture("personio.xml"), slug="acme")
    assert jobs[0].external_job_id == "555"
    assert jobs[0].location == "Berlin"
    assert jobs[0].department == "Engineering"
    assert jobs[0].content_text == "Ship the ledger."
    assert jobs[0].apply_url == "https://acme.jobs.personio.com/job/555"
    assert jobs[0].updated_at is not None and jobs[0].updated_at.year == 2026
    script = ScriptedTransport(
        [httpx.Response(404), httpx.Response(200, content=_fixture("personio.xml"))]
    )

    async def scenario() -> str:
        client = AtsHttpClient(transport=httpx.MockTransport(script))
        try:
            _result, fetched = await fetch_board(client, "personio", "acme")
        finally:
            await client.aclose()
        assert fetched[0].title == "Backend Engineer"
        return str(script.calls[1].url)

    assert _run(scenario()) == personio_de_url("acme")


def test_recruitee_and_workable_parsers() -> None:
    offer = parse_recruitee(_fixture("recruitee.json"))[0]
    assert offer.location == "Amsterdam, Netherlands"
    assert offer.content_text == "Model the warehouse."
    assert offer.updated_at is not None and offer.updated_at.year == 2026
    role = parse_workable(_fixture("workable.json"))[0]
    assert role.external_job_id == "AE1"
    assert role.department == "Sales"
    assert role.location == "London, England, United Kingdom"
    assert role.content_text == "Sell clearly."
    assert role.updated_at is not None and role.updated_at.year == 2026


def test_plan_poll_missed_ids_and_ingested_events() -> None:
    employer = _stripe()
    plan = plan_poll(employer, ["a", "b", "c"], ["b", "d", "b"])
    assert plan.missed_ids == ["a", "c"]
    assert [event.external_job_id for event in plan.events] == ["b", "d"]
    assert POLL_INTERVAL_HOURS == 6
    for event in plan.events:
        checked = JobIngestedEvent.model_validate(event.model_dump())
        assert checked.source == "greenhouse"
        assert checked.ats_host == "boards-api.greenhouse.io"
        uuid.UUID(checked.job_id)
        again = validate_event_payload("job.ingested", _event_payload(checked))
        assert isinstance(again, JobIngestedEvent)
    repeat = plan_poll(employer, [], ["b"]).events[0].job_id
    assert repeat == plan.events[0].job_id


def test_plan_poll_lever_host_and_blank_id() -> None:
    employer = EmployerSeed(
        brand_name="Spotify",
        normalized_name="spotify",
        domain="spotify.com",
        hq_country="SE",
        ats_type="lever_us",
        ats_slug="spotify",
    )
    plan = plan_poll(employer, ["old"], ["new"])
    assert plan.missed_ids == ["old"]
    assert plan.events[0].ats_host == "api.lever.co"
    assert plan.events[0].source == "lever_us"
    with pytest.raises(ValueError):
        plan_poll(employer, [], [" "])


def test_seed_readme_marks_sample_and_ban() -> None:
    text = (SEED_DIR / "README.md").read_text(encoding="utf-8").lower()
    assert "starter sample" in text
    assert "3000" in text
    assert "banned" in text


def test_initial_slugs_are_a_checked_sample() -> None:
    rows = _loader().load_initial_seeds()
    assert all(isinstance(row, EmployerSeed) for row in rows)
    assert 30 <= len(rows) <= 60
    pairs = [(row.ats_type, row.ats_slug) for row in rows]
    assert len(pairs) == len(set(pairs))
    assert {row.ats_type for row in rows} <= set(ATS_BOARD_TYPES)
    assert {"greenhouse", "lever_us", "ashby"} <= {row.ats_type for row in rows}


def test_loader_accepts_three_thousand_rows(tmp_path: Path) -> None:
    path = tmp_path / "bulk.csv"
    columns = _loader().CSV_COLUMNS
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(columns)
        for index in range(3000):
            writer.writerow(
                [
                    f"Brand {index}",
                    f"brand {index}",
                    f"b{index}.example",
                    "US",
                    "greenhouse",
                    f"brand{index}",
                ]
            )
    rows = _load_seeds(path)
    assert len(rows) == 3000
    assert rows[0].ats_type == "greenhouse"
    assert rows[2999].ats_slug == "brand2999"


def test_loader_rejects_unknown_columns(tmp_path: Path) -> None:
    path = tmp_path / "bad.csv"
    path.write_text("name,ats_slug\nA,a\n", encoding="utf-8")
    with pytest.raises(ValueError):
        _load_seeds(path)
