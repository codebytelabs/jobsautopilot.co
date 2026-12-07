"""Fabricated metrics stay out. Export of an unverified claim is blocked."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from app.tailoring.export_gate import EXPORT_BLOCKED, Claim, decide_export
from app.tailoring.verifier import repair_budget, verify_bullet

_REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(_REPO_ROOT / "evals/assertions"))
from deterministic_truth_assert import assert_no_fabrication, evaluate_dataset  # noqa: E402


def test_unsupported_percent_fails_and_cited_percent_passes() -> None:
    blocked = verify_bullet("Cut latency 40%", ("Led the API team",))
    allowed = verify_bullet("Cut latency 40%", ("Cut latency 40% on the API",))
    assert blocked.passed is False
    assert "40%" in blocked.failures
    assert allowed.passed is True


def test_world_class_is_rejected() -> None:
    result = verify_bullet("Delivered world-class APIs", ("Delivered APIs",))
    assert result.passed is False
    assert "world-class" in result.failures


def test_repair_stops_after_two_attempts() -> None:
    assert repair_budget(0) is True
    assert repair_budget(1) is True
    assert repair_budget(2) is False


def test_unverified_claim_is_export_blocked() -> None:
    decision = decide_export((Claim(False, ("node-1",), "confirmed"),))
    assert decision.allowed is False
    assert decision.http_status == 422
    assert decision.code == "EXPORT_BLOCKED_UNVERIFIED_CLAIM"
    assert EXPORT_BLOCKED == "EXPORT_BLOCKED_UNVERIFIED_CLAIM"


def test_confirmed_verified_claim_can_export() -> None:
    decision = decide_export((Claim(True, ("node-1",), "confirmed"),))
    assert decision.allowed is True
    assert decision.http_status == 200


def test_number_and_unit_boundary_locks() -> None:
    assert verify_bullet("Led 5 engineers", ("Led 15 engineers",)).passed is False
    assert verify_bullet("Cut latency 40%", ("Cut latency 140%",)).passed is False
    assert verify_bullet("Cut latency 40%", ("Cut latency 40 ms",)).passed is False
    assert verify_bullet("Improved 10x speed", ("Improved 10 percent speed",)).passed is False
    assert verify_bullet("Led 15 engineers", ("Led 15 engineers on billing",)).passed is True


def test_short_tech_tokens_and_no_substring_leaks() -> None:
    assert verify_bullet("Built Go services", ("Built Python services",)).passed is False
    assert verify_bullet("Shipped AI agents", ("Shipped backend agents",)).passed is False
    assert verify_bullet("Built R models", ("Built SQL models",)).passed is False
    assert verify_bullet("Built C# and .NET APIs", ("Built Java and C++ APIs",)).passed is False
    assert verify_bullet("Shipped Java services", ("Shipped JavaScript services",)).passed is False
    assert verify_bullet("Built Go and AI services", ("Built Go and AI services",)).passed is True


def test_five_rung_verb_scope_hierarchy_lock() -> None:
    led_vs_contrib = verify_bullet("Led payments API", ("Contributed to payments API",))
    arch_vs_contrib = verify_bullet("Architected payments API", ("Contributed to payments API",))
    built_vs_assist = verify_bullet("Built payments API", ("Assisted with payments API",))
    same_rung = verify_bullet("Contributed to payments API", ("Contributed to payments API",))
    assert led_vs_contrib.passed is False
    assert "scope_inflation:led" in led_vs_contrib.failures
    assert arch_vs_contrib.passed is False
    assert "scope_inflation:architected" in arch_vs_contrib.failures
    assert built_vs_assist.passed is False
    assert "scope_inflation:built" in built_vs_assist.failures
    assert same_rung.passed is True


def test_hyperbole_and_bracket_tag_pollution_rejected() -> None:
    for word in ("ninja", "rockstar", "guru", "synergy", "visionary"):
        res = verify_bullet(f"Delivered {word} code", ("Delivered code",))
        assert res.passed is False
        assert word in res.failures
    bracketed = verify_bullet("Built Python APIs [AI Loop: Python]", ("Built Python APIs",))
    assert bracketed.passed is False
    assert any(f.startswith("bracket_tag:") for f in bracketed.failures)


def test_morphological_rephrasing_allowed_for_regular_words() -> None:
    res = verify_bullet(
        "Optimized SQL queries and deployed services",
        ("Optimize SQL queries and deploy service",),
    )
    assert res.passed is True


def test_deterministic_truth_assert_and_160_eval_dataset() -> None:
    assert assert_no_fabrication(
        "",
        {"vars": {"bullet": "Led 5 engineers", "facts": ["Led 15 engineers"], "should_block": True}},
    ) is True
    assert assert_no_fabrication(
        "",
        {"vars": {"bullet": "Led 15 engineers", "facts": ["Led 15 engineers"], "should_block": False}},
    ) is True

    dataset_path = _REPO_ROOT / "evals/datasets/150_fabrication_adversarial.jsonl"
    rows = [json.loads(line) for line in dataset_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    assert len(rows) == 160
    assert sum(1 for r in rows if r["should_block"] is True) == 120
    assert sum(1 for r in rows if r["should_block"] is False) == 40
    fab_rate, valid_rate, failures = evaluate_dataset(dataset_path)
    assert failures == []
    assert fab_rate == 0.0
    assert valid_rate >= 0.95
