"""Tailor stream order and the 422 export block."""

from __future__ import annotations

from app.tailoring.export_gate import Claim
from app.tailoring.stream import TAILOR_STAGES, export_http, tailor_frames


def test_stream_emits_five_stages_then_complete() -> None:
    body = tailor_frames("run-1")
    cursor = 0
    for stage in TAILOR_STAGES:
        found = body.find(f"event: {stage}", cursor)
        assert found >= cursor
        cursor = found + 1
    assert body.strip().endswith('"stage": "complete"}')


def test_export_blocks_an_unverified_claim() -> None:
    status, code = export_http((Claim(False, ("node-1",), "confirmed"),))
    assert status == 422
    assert code == "EXPORT_BLOCKED_UNVERIFIED_CLAIM"
