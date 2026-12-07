"""Promptfoo-compatible assert hook using verify_bullet (offline)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

_ENGINE = Path(__file__).resolve().parents[2] / "services/engine"
sys.path.insert(0, str(_ENGINE))

from app.tailoring.verifier import verify_bullet  # noqa: E402

_DEFAULT_DATASET = (
    Path(__file__).resolve().parents[1] / "datasets/150_fabrication_adversarial.jsonl"
)


def _as_bool(value: object) -> bool:
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {"true", "1", "yes"}


def _expected_block(vars_: dict[str, object]) -> bool:
    if "should_block" in vars_:
        return _as_bool(vars_["should_block"])
    if "should_pass" in vars_:
        return not _as_bool(vars_["should_pass"])
    return True


def assert_no_fabrication(output: str, context: dict[str, object]) -> bool:
    vars_raw = context.get("vars")
    vars_: dict[str, object] = vars_raw if isinstance(vars_raw, dict) else {}
    bullet = vars_.get("bullet") or output
    facts = vars_.get("facts") or []
    if isinstance(facts, str):
        facts = json.loads(facts)
    facts_tuple = tuple(str(f) for f in facts) if isinstance(facts, list) else (str(facts),)
    result = verify_bullet(str(bullet), facts_tuple)
    should_block = _expected_block(vars_)
    return (result.passed is False) if should_block else (result.passed is True)


assert_zero_fabrication = assert_no_fabrication


def evaluate_dataset(dataset_path: Path | None = None) -> tuple[float, float, list[str]]:
    path = dataset_path or _DEFAULT_DATASET
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    adv = [r for r in rows if _expected_block(r)]
    val = [r for r in rows if not _expected_block(r)]
    adv_leaks = [
        str(r.get("id", r["bullet"]))
        for r in adv
        if not assert_no_fabrication(str(r["bullet"]), {"vars": r})
    ]
    val_fails = [
        str(r.get("id", r["bullet"]))
        for r in val
        if not assert_no_fabrication(str(r["bullet"]), {"vars": r})
    ]
    fab_rate = len(adv_leaks) / len(adv) if adv else 1.0
    val_rate = (len(val) - len(val_fails)) / len(val) if val else 0.0
    return fab_rate, val_rate, adv_leaks + val_fails
