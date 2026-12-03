"""Pure ATS poll planner. No live Hatchet client and no Postgres."""

from __future__ import annotations

import uuid
from collections.abc import Sequence

from pydantic import BaseModel, ConfigDict

from app.core.hatchet import JobIngestedEvent
from app.ingestion.ats.models import EmployerSeed
from app.ingestion.ats.urls import board_host

POLL_INTERVAL_HOURS = 6


class PollPlan(BaseModel):
    """Ingest events for fetched ids, plus ids present before and missing now."""

    model_config = ConfigDict(extra="forbid")
    events: list[JobIngestedEvent]
    missed_ids: list[str]


def plan_poll(
    employer: EmployerSeed, previous_ids: Sequence[str], fetched_ids: Sequence[str]
) -> PollPlan:
    """Build ingest events and the missed id list (previous ids absent from fetched)."""
    fetched = _dedupe(fetched_ids)
    fetched_set = set(fetched)
    missed = [job_id for job_id in previous_ids if job_id not in fetched_set]
    host = board_host(employer.ats_type, employer.ats_slug)
    events = [_event(employer.ats_type, host, external_id) for external_id in fetched]
    return PollPlan(events=events, missed_ids=missed)


def _event(source: str, host: str, external_id: str) -> JobIngestedEvent:
    if not external_id.strip():
        raise ValueError("empty external_job_id")
    return JobIngestedEvent(
        job_id=_job_id(source, external_id),
        source=source,
        external_job_id=external_id,
        ats_host=host,
    )


def _job_id(source: str, external_id: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"jobsautopilot:{source}:{external_id}"))


def _dedupe(ids: Sequence[str]) -> list[str]:
    seen: set[str] = set()
    unique: list[str] = []
    for item in ids:
        if item in seen:
            continue
        seen.add(item)
        unique.append(item)
    return unique
