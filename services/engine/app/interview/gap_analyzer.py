"""Find up to eight high-leverage gaps in a truth ledger."""

from __future__ import annotations

import re
from typing import TypedDict

_METRIC = re.compile(r"(\d|%|\$|₹|€|£)")
_CEFR = re.compile(r"\b(A1|A2|B1|B2|C1|C2)\b")


class TruthNode(TypedDict):
    id: str
    user_id: str
    node_type: str
    canonical_text: str
    status: str


class Gap(TypedDict):
    code: str
    node_id: str | None


def analyze_gaps(nodes: list[TruthNode], target_countries: list[str]) -> list[Gap]:
    gaps = [_metric_gap(node) for node in nodes]
    gaps.extend(_cefr_gap(nodes, target_countries))
    return [gap for gap in gaps if gap is not None][:8]


def _metric_gap(node: TruthNode) -> Gap | None:
    if node["node_type"] not in {"employment", "achievement"}:
        return None
    if _METRIC.search(node["canonical_text"]):
        return None
    return {"code": "missing_metric", "node_id": node["id"]}


def _cefr_gap(nodes: list[TruthNode], countries: list[str]) -> list[Gap]:
    if "de_dach" not in countries and "nl_eu" not in countries:
        return []
    if any(_CEFR.search(node["canonical_text"]) for node in nodes):
        return []
    return [{"code": "missing_cefr", "node_id": None}]
