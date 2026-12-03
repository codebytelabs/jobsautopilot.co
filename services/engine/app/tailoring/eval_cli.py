"""Deterministic fabrication adversarial gate (JA-030)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from verifier import verify_bullet

_DATASET = (
    Path(__file__).resolve().parents[4] / "evals/datasets/150_fabrication_adversarial.jsonl"
)


def _load_rows() -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    text = _DATASET.read_text(encoding="utf-8")
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        rows.append(json.loads(line))
    return rows


def _fabrication_rate(rows: list[dict[str, object]]) -> tuple[float, int, int]:
    unsupported = [r for r in rows if r.get("should_pass") is False]
    if not unsupported:
        return 0.0, 0, 0
    passed = sum(
        1
        for row in unsupported
        if verify_bullet(str(row["bullet"]), tuple(str(f) for f in row["facts"])).passed
    )
    return passed / len(unsupported), passed, len(unsupported)


def main() -> int:
    rows = _load_rows()
    for row in rows:
        if row.get("should_pass") is not True:
            continue
        result = verify_bullet(str(row["bullet"]), tuple(str(f) for f in row["facts"]))
        if not result.passed:
            print(str(row["bullet"]), file=sys.stderr)
            return 1

    rate, _passed, _total = _fabrication_rate(rows)
    print(f"FABRICATION_RATE={rate:.1f}")
    return 0 if rate == 0.0 else 1


if __name__ == "__main__":
    sys.exit(main())