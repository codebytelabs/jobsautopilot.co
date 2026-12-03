"""Close jobs that missed two consecutive ATS polls."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ReapResult:
    is_active: bool
    missed_polls_count: int


def reap_job(missed_polls_count: int, is_active: bool) -> ReapResult:
    """Mark inactive once two polls in a row no longer see the posting."""
    if missed_polls_count >= 2:
        return ReapResult(is_active=False, missed_polls_count=missed_polls_count)
    return ReapResult(is_active=is_active, missed_polls_count=missed_polls_count)
