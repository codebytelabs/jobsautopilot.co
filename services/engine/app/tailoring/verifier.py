"""Lock A: every number and tool token in a bullet must exist in cited facts."""

from __future__ import annotations

import re
from dataclasses import dataclass

_NUMBER = re.compile(r"\d+(?:\.\d+)?%?")
_TOKEN = re.compile(r"[A-Za-z][A-Za-z0-9+#.]{1,}")
_BANNED = ("world-class", "best-in-class", "unparalleled")
_STOP = {
    "a", "an", "the", "and", "or", "of", "to", "in", "for", "with", "on", "at", "by", "from",
    "led", "built", "using", "team", "over", "into",
}


@dataclass(frozen=True, slots=True)
class LockResult:
    passed: bool
    failures: tuple[str, ...]


def verify_bullet(bullet: str, cited_facts: tuple[str, ...]) -> LockResult:
    haystack = " ".join(cited_facts).lower()
    failures: list[str] = []
    _ban(bullet, failures)
    _numbers(bullet, haystack, failures)
    _tokens(bullet, haystack, failures)
    return LockResult(len(failures) == 0, tuple(failures))


def _ban(bullet: str, failures: list[str]) -> None:
    lowered = bullet.lower()
    for phrase in _BANNED:
        if phrase in lowered:
            failures.append(phrase)


def _numbers(bullet: str, haystack: str, failures: list[str]) -> None:
    for match in _NUMBER.findall(bullet):
        if match.lower() not in haystack:
            failures.append(match)


def _tokens(bullet: str, haystack: str, failures: list[str]) -> None:
    for token in _TOKEN.findall(bullet):
        if token.lower() in _STOP or len(token) < 3:
            continue
        if token.lower() not in haystack:
            failures.append(token)


def repair_budget(attempts: int) -> bool:
    """True while another drafter retry is still allowed. Cap is 2."""
    return attempts < 2
