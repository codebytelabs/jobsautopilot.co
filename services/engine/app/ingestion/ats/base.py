"""Polite async HTTP client for keyless public ATS boards."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Literal

import httpx

from app.core.hatchet import ATS_RATE_LIMIT_KEYS
from app.ingestion.ats.models import ConditionalCache, FetchResult

USER_AGENT = "JobsAutopilotBot/1.0 (+https://jobsautopilot.co/bot)"
RETRYABLE_STATUS = frozenset({429, 500, 502, 503, 504})
Sleeper = Callable[[float], Awaitable[None]]


class CircuitBreaker:
    """Failure counters keyed by host. Opens when a host reaches the threshold."""

    def __init__(self, *, failure_threshold: int = 5) -> None:
        if failure_threshold < 1:
            raise ValueError("failure_threshold must be >= 1")
        self.failure_threshold = failure_threshold
        self._failures: dict[str, int] = {}

    def failures(self, host: str) -> int:
        """Return the recorded failure count for host."""
        return self._failures.get(host, 0)

    def is_open(self, host: str) -> bool:
        """Return whether host has reached the failure threshold."""
        return self.failures(host) >= self.failure_threshold

    def record_success(self, host: str) -> None:
        """Clear the failure counter after a successful response."""
        self._failures[host] = 0

    def record_failure(self, host: str) -> int:
        """Increment and return the failure counter for host."""
        count = self.failures(host) + 1
        self._failures[host] = count
        return count


class CircuitOpenError(Exception):
    """Raised when a host circuit is open and no request is sent."""

    def __init__(self, host: str) -> None:
        self.host = host
        super().__init__(f"circuit open for {host}")


class AtsHttpError(Exception):
    """Non-retryable HTTP failure, or retries exhausted."""

    def __init__(self, status_code: int, url: str) -> None:
        self.status_code = status_code
        self.url = url
        super().__init__(f"HTTP {status_code} for {url}")


class _RetryableStatus(Exception):
    def __init__(self, status_code: int) -> None:
        self.status_code = status_code
        super().__init__(str(status_code))


def backoff_delay_seconds(
    attempt: int, *, base_seconds: float = 0.5, cap_seconds: float = 30.0
) -> float:
    """Pure exponential delay for a retry attempt. Does not sleep."""
    if attempt < 0:
        raise ValueError("attempt must be >= 0")
    return min(cap_seconds, base_seconds * (2.0**attempt))


def conditional_headers(cache: ConditionalCache | None) -> dict[str, str]:
    """Build request headers, including validators when a cache entry exists."""
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json, application/xml, text/xml",
    }
    if cache is None:
        return headers
    if cache.etag:
        headers["If-None-Match"] = cache.etag
    if cache.last_modified:
        headers["If-Modified-Since"] = cache.last_modified
    return headers


def known_rate_key(key: str) -> str:
    """Return key when it is one of ATS_RATE_LIMIT_KEYS."""
    for known in ATS_RATE_LIMIT_KEYS:
        if known == key:
            return known
    raise ValueError(f"unknown rate limit key: {key}")


def host_of(url: str) -> str:
    """Return the URL host or raise when it is missing."""
    host = httpx.URL(url).host
    if not host:
        raise ValueError("url missing host")
    return host


def response_result(
    response: httpx.Response, status: Literal["ok", "not_modified"], key: str
) -> FetchResult:
    """Map an httpx response into a FetchResult. 304 carries an empty body."""
    body = b"" if status == "not_modified" else bytes(response.content)
    return FetchResult(
        status=status,
        body=body,
        etag=response.headers.get("etag"),
        last_modified=response.headers.get("last-modified"),
        rate_limit_key=key,
    )


def _resolve_client(
    client: httpx.AsyncClient | None, transport: httpx.AsyncBaseTransport | None
) -> tuple[httpx.AsyncClient, bool]:
    if client is not None:
        return client, False
    if transport is None:
        raise ValueError("inject an AsyncClient or transport")
    return httpx.AsyncClient(transport=transport, follow_redirects=False, timeout=15.0), True


class AtsHttpClient:
    """Async GET helper. Inject an AsyncClient or a MockTransport. Does not sleep."""

    def __init__(
        self,
        client: httpx.AsyncClient | None = None,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
        breaker: CircuitBreaker | None = None,
        max_attempts: int = 3,
        sleeper: Sleeper | None = None,
    ) -> None:
        """Bind an injected client or transport. sleeper is unused unless provided."""
        if max_attempts < 1:
            raise ValueError("max_attempts must be >= 1")
        self._breaker = breaker or CircuitBreaker()
        self._max_attempts = max_attempts
        self._sleeper = sleeper
        self._client, self._owns_client = _resolve_client(client, transport)

    @property
    def breaker(self) -> CircuitBreaker:
        """Per-host circuit breaker used by this client."""
        return self._breaker

    async def aclose(self) -> None:
        """Close the client only when this wrapper created it."""
        if self._owns_client:
            await self._client.aclose()

    async def get(
        self,
        url: str,
        *,
        cache: ConditionalCache | None = None,
        rate_limit_key: str,
    ) -> FetchResult:
        """GET url. A 304 returns status not_modified and does not include a body."""
        host = host_of(url)
        key = known_rate_key(rate_limit_key)
        last_status = 0
        for attempt in range(self._max_attempts):
            self._raise_if_open(host)
            try:
                return await self._once(url, cache, host, key)
            except _RetryableStatus as exc:
                last_status = self._note_retry(host, exc)
                if self._should_stop(attempt, host):
                    break
                await self._pause(attempt)
        if self._breaker.is_open(host):
            raise CircuitOpenError(host)
        raise AtsHttpError(last_status, url)

    def _raise_if_open(self, host: str) -> None:
        if self._breaker.is_open(host):
            raise CircuitOpenError(host)

    def _note_retry(self, host: str, exc: _RetryableStatus) -> int:
        self._breaker.record_failure(host)
        return exc.status_code

    def _should_stop(self, attempt: int, host: str) -> bool:
        return attempt + 1 >= self._max_attempts or self._breaker.is_open(host)

    async def _pause(self, attempt: int) -> None:
        delay = backoff_delay_seconds(attempt)
        if self._sleeper is not None:
            await self._sleeper(delay)

    async def _once(
        self, url: str, cache: ConditionalCache | None, host: str, key: str
    ) -> FetchResult:
        try:
            response = await self._client.get(url, headers=conditional_headers(cache))
        except httpx.HTTPError as exc:
            raise _RetryableStatus(0) from exc
        if response.status_code == 304:
            self._breaker.record_success(host)
            return response_result(response, "not_modified", key)
        if response.status_code in RETRYABLE_STATUS:
            raise _RetryableStatus(response.status_code)
        if response.status_code >= 300:
            raise AtsHttpError(response.status_code, url)
        self._breaker.record_success(host)
        return response_result(response, "ok", key)
