"""Fabricated metrics stay out. Export of an unverified claim is blocked."""

from __future__ import annotations

from app.tailoring.export_gate import EXPORT_BLOCKED, Claim, decide_export
from app.tailoring.verifier import repair_budget, verify_bullet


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
