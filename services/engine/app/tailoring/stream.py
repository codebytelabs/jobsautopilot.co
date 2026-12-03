"""Ordered tailor stages and the export decision the web route returns."""

from __future__ import annotations

from app.tailoring.export_gate import Claim, decide_export

TAILOR_STAGES: tuple[str, ...] = (
    "stage_1_jd_dissect",
    "stage_2_truth_select",
    "stage_3_fact_audit",
    "stage_4_typst_compile",
    "stage_5_ats_qa",
    "complete",
)


def tailor_frames(run_id: str) -> str:
    return "".join(_frame(run_id, stage) for stage in TAILOR_STAGES)


def export_http(claims: tuple[Claim, ...]) -> tuple[int, str]:
    decision = decide_export(claims)
    return decision.http_status, decision.code


def _frame(run_id: str, stage: str) -> str:
    return f'event: {stage}\ndata: {{"run_id": "{run_id}", "stage": "{stage}"}}\n\n'
