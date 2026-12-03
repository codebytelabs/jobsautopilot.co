"""Parity and ghost/reaper checks. Fifty keys are generated, not scraped."""

from __future__ import annotations

import hashlib

from app.ingestion.canonicalize import canonical_key, canonical_material
from app.ingestion.ghost import GhostInput, score_ghost
from app.workers.ghost_reaper import reap_job


def test_fifty_canonical_keys_match_hashlib() -> None:
    for index in range(50):
        material = canonical_material(f"Co {index}", f"Role {index}", "SG", "Remote")
        expect = hashlib.sha256(material.encode()).hexdigest()
        assert canonical_key(f"Co {index}", f"Role {index}", "SG", "Remote") == expect


def test_closed_job_reaps_at_two_missed_polls() -> None:
    assert reap_job(1, True).is_active is True
    assert reap_job(2, True).is_active is False


def test_evergreen_repost_is_high_and_fresh_ats_is_low() -> None:
    high = score_ghost(
        GhostInput(70, 3, True, "Always hiring talent pool", 0.1, False, False, None, False)
    )
    low = score_ghost(
        GhostInput(1, 0, False, "Payments team in Singapore", 0.9, True, True, 1, True)
    )
    assert high.risk == "high"
    assert high.penalty == -20
    assert high.reasons[0] == "High ghost-job risk signals"
    assert "fake" not in " ".join(high.reasons).lower()
    assert low.risk == "low"
