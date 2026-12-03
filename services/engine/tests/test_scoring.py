"""Deterministic rubric. Extracted facts do not score. Two runs stay identical."""

from __future__ import annotations

import time

from app.scoring.filters import FilterJob, FilterPrefs, hard_filter, rrf
from app.scoring.rubric import Fact, RubricInput, score_job


def _sample() -> RubricInput:
    return RubricInput(
        ("python", "sql"),
        (Fact("confirmed", ("python",), True),),
        0,
        False,
        "verified_sponsor",
        1,
        False,
        True,
        True,
        True,
        1,
        1,
        True,
        0,
    )


def test_two_runs_are_identical_and_grade_b() -> None:
    first = score_job(_sample())
    second = score_job(_sample())
    assert first == second
    assert first.total == 84
    assert first.grade == "B"


def test_extracted_facts_add_zero_skill_and_evidence() -> None:
    card = score_job(
        RubricInput(
            ("python", "sql"),
            (Fact("extracted", ("python", "sql"), True),),
            0,
            False,
            "verified_sponsor",
            1,
            False,
            True,
            True,
            True,
            1,
            1,
            True,
            0,
        )
    )
    assert card.components["skills"] == 0
    assert card.components["evidence"] == 0


def test_skipped_job_names_the_country_reason() -> None:
    job = FilterJob("job-1", True, 3, "US", "Acme", "remote", 1000, "verified_sponsor")
    prefs = FilterPrefs(("SG",), (), ("remote",), None, False)
    passed, reasons = hard_filter(job, prefs)
    assert passed is False
    assert "Country is outside targets" in reasons


def test_rrf_prefers_a_better_vector_rank() -> None:
    assert rrf(1, 10) > rrf(10, 10)


def test_ten_thousand_filters_finish() -> None:
    prefs = FilterPrefs(("SG",), (), ("remote",), None, False)
    started = time.perf_counter()
    kept = 0
    for index in range(10_000):
        job = FilterJob(str(index), True, 1, "SG", "Acme", "remote", None, "unverified")
        passed, _reasons = hard_filter(job, prefs)
        kept += int(passed)
    elapsed_ms = (time.perf_counter() - started) * 1000
    assert kept == 10_000
    assert elapsed_ms < 500
