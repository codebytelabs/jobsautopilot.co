"""SSRF-hardened job URL import. DNS answers are supplied by the caller."""

from __future__ import annotations

import ipaddress
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal
from urllib.parse import urlparse

ApplyTier = Literal["T0", "T1", "T2", "T3"]
Resolver = Callable[[str], list[str]]


class ImportRejected(Exception):
    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


@dataclass(frozen=True, slots=True)
class ImportDecision:
    source: Literal["url", "text"]
    text: str
    apply_tier: ApplyTier
    host: str | None


def import_job(*, url: str | None, text: str | None, resolve: Resolver) -> ImportDecision:
    if url:
        return _from_url(url, resolve)
    if text and text.strip():
        return ImportDecision("text", text.strip(), "T1", None)
    raise ImportRejected(400, "Paste a job URL or the job description text.")


def _from_url(url: str, resolve: Resolver) -> ImportDecision:
    host = (urlparse(url).hostname or "").lower().rstrip(".")
    if _linkedin(host):
        raise ImportRejected(422, _linkedin_copy())
    if host == "singpass.gov.sg" or host.endswith(".singpass.gov.sg"):
        raise ImportRejected(422, "This portal stays manual. Paste the description text.")
    _reject_resolved(host, resolve)
    tier: ApplyTier = "T0" if _mcf(host) else "T1"
    return ImportDecision("url", url, tier, host)


def _reject_resolved(host: str, resolve: Resolver) -> None:
    for answer in resolve(host):
        if _forbidden_ip(str(answer)):
            raise ImportRejected(400, "That address is not a public job host.")


def _forbidden_ip(value: str) -> bool:
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return True
    return (
        address.is_private
        or address.is_loopback
        or address.is_link_local
        or address.is_reserved
        or address.is_multicast
    )


def _linkedin(host: str) -> bool:
    return host == "linkedin.com" or host.endswith(".linkedin.com")


def _mcf(host: str) -> bool:
    return host == "mycareersfuture.gov.sg" or host.endswith(".mycareersfuture.gov.sg")


def _linkedin_copy() -> str:
    return (
        "We respect LinkedIn's terms and never scrape it. "
        "Paste the job description text directly instead."
    )
