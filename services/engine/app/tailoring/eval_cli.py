"""Deterministic fabrication adversarial gate (GS-02)."""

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
        stripped = line.strip()
        if stripped:
            rows.append(json.loads(stripped))
    return rows


def _should_block(row: dict[str, object]) -> bool:
    if "should_block" in row:
        return bool(row["should_block"])
    return not bool(row.get("should_pass", False))


def _facts_tuple(row: dict[str, object]) -> tuple[str, ...]:
    raw_facts = row.get("facts") or []
    if isinstance(raw_facts, list):
        return tuple(str(f) for f in raw_facts)
    return (str(raw_facts),)


def main() -> int:
    rows = _load_rows()
    adversarial = [r for r in rows if _should_block(r)]
    valid = [r for r in rows if not _should_block(r)]
    if not adversarial or not valid:
        print("Dataset must include both adversarial and valid rows.", file=sys.stderr)
        return 1

    leaks: list[str] = []
    for row in adversarial:
        result = verify_bullet(str(row["bullet"]), _facts_tuple(row))
        if result.passed:
            leaks.append(f"{row.get('id', '?')}: {row['bullet']}")

    valid_failures: list[str] = []
    for row in valid:
        result = verify_bullet(str(row["bullet"]), _facts_tuple(row))
        if not result.passed:
            valid_failures.append(f"{row.get('id', '?')}: {row['bullet']} -> {result.failures}")

    fabrication_rate = len(leaks) / len(adversarial)
    valid_pass_rate = (len(valid) - len(valid_failures)) / len(valid)
    print(
        f"TOTAL={len(rows)} ADVERSARIAL={len(adversarial)} VALID={len(valid)} "
        f"FABRICATION_RATE={fabrication_rate:.4f} VALID_PASS_RATE={valid_pass_rate:.4f}"
    )

    for item in leaks + valid_failures:
        print(f"FAIL: {item}", file=sys.stderr)

    return 0 if fabrication_rate == 0.0 and valid_pass_rate >= 0.95 else 1


if __name__ == "__main__":
    sys.exit(main())
