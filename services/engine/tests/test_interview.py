"""Gap analyzer, eight-turn stop, and tenant isolation."""

from __future__ import annotations

import pytest

from app.interview.engine import advance_turn
from app.interview.gap_analyzer import TruthNode, analyze_gaps
from app.interview.ledger import MemoryLedger, TenantMismatch

USER = "11111111-1111-4111-8111-111111111111"
OTHER = "22222222-2222-4222-8222-222222222222"


def test_gap_analyzer_flags_missing_metrics_and_dach_cefr() -> None:
    nodes = [_node("employment", "Led the platform team")]
    gaps = analyze_gaps(nodes, ["de_dach"])
    codes = {gap["code"] for gap in gaps}
    assert codes == {"missing_metric", "missing_cefr"}


def test_interview_hard_stops_at_turn_8() -> None:
    turn = 0
    complete = False
    for _ in range(8):
        result = advance_turn(turn, "I shipped the billing service")
        turn = result.turn_index
        complete = result.is_complete
    assert turn == 8
    assert complete is True


def test_confirm_sets_confirmed_at_and_blocks_other_tenants() -> None:
    ledger = MemoryLedger()
    ledger.add(_node("skill", "PostgreSQL"))
    confirmed = ledger.confirm(USER, "node-1")
    assert confirmed.node["status"] == "confirmed"
    assert confirmed.confirmed_at is not None
    with pytest.raises(TenantMismatch):
        ledger.confirm(OTHER, "node-1")


def _node(node_type: str, text: str) -> TruthNode:
    return {
        "id": "node-1",
        "user_id": USER,
        "node_type": node_type,
        "canonical_text": text,
        "status": "extracted",
    }
