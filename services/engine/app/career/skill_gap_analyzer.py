"""Rank missing skills by frequency across saved jobs."""

from __future__ import annotations

from collections import Counter


def top_missing_skills(jobs: list[dict[str, object]], limit: int = 5) -> list[dict[str, int | str]]:
    counter: Counter[str] = Counter()
    for job in jobs:
        raw = job.get("missing_skills") or []
        if not isinstance(raw, list):
            continue
        for skill in raw:
            name = str(skill).strip().lower()
            if name:
                counter[name] += 1
    ranked = counter.most_common(limit)
    return [{"skill": name, "job_count": count} for name, count in ranked]