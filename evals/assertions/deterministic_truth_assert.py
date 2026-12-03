"""Promptfoo-compatible assert hook using verify_bullet (offline)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

_ENGINE = Path(__file__).resolve().parents[2] / "services/engine"
sys.path.insert(0, str(_ENGINE))

from app.tailoring.verifier import verify_bullet  # noqa: E402


def assert_no_fabrication(output: str, context: dict) -> bool:
    vars_ = context.get("vars") or {}
    bullet = vars_.get("bullet") or output
    facts = vars_.get("facts") or []
    if isinstance(facts, str):
        facts = json.loads(facts)
    return verify_bullet(str(bullet), tuple(str(f) for f in facts)).passed is False