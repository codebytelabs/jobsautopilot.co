"""Route a task through an injected generate(prompt) port."""

from __future__ import annotations

import json
import time
from collections.abc import Callable
from dataclasses import dataclass

from pydantic_ai.models.function import FunctionModel

from app.ai.budget_guard import BudgetPlan, assert_within_budget
from app.ai.json_text import build_repair_prompt, try_parse_model_json
from app.ai.pii_redactor import redact_pii, restore_json_value
from app.ai.ports import GeneratePort
from app.ai.prompt_loader import load_prompt
from app.ai.route_table import RouteDecision, TaskName, select_route
from app.ai.sdk_port import routed_function_model
from app.ai.telemetry import LlmTelemetryRecord, build_llm_telemetry, estimate_tokens


class SchemaRepairError(Exception):
    """Model text was not JSON on the first call or the single repair call."""

    attempts: int

    def __init__(self, attempts: int) -> None:
        super().__init__(f"Model JSON invalid after {attempts} attempts")
        self.attempts = attempts


@dataclass(frozen=True, slots=True)
class RouterCallInput:
    task: TaskName
    text: str
    generate: GeneratePort
    plan: BudgetPlan
    spent_today_usd: float
    call_cost_usd: float
    purpose: str
    allow_contact_fields: bool = False
    now_ms: Callable[[], int] | None = None


@dataclass(frozen=True, slots=True)
class RouterCallResult:
    route: RouteDecision
    output: object
    text: str
    telemetry: LlmTelemetryRecord


def render_prompt(body: str, redacted_user: str) -> str:
    return f"{body}\n\nINPUT:\n{redacted_user}"


def function_model_for(task: TaskName, generate: GeneratePort) -> FunctionModel:
    return routed_function_model(task, generate)


def run_routed_call(call: RouterCallInput) -> RouterCallResult:
    route = select_route(call.task)
    redaction = redact_pii(call.text, allow_contact_fields=call.allow_contact_fields)
    request = render_prompt(load_prompt(route.prompt_id).body, redaction.redacted)
    assert_within_budget(call.plan, call.spent_today_usd, call.call_cost_usd)
    started = _clock(call)
    payload, raw = _complete_json(call.generate, request)
    output = restore_json_value(payload, redaction)
    return RouterCallResult(
        route=route,
        output=output,
        text=json.dumps(output),
        telemetry=_telemetry(call, route, request, raw, _clock(call) - started),
    )


def _clock(call: RouterCallInput) -> int:
    if call.now_ms is None:
        return time.perf_counter_ns() // 1_000_000
    return call.now_ms()


def _complete_json(generate: GeneratePort, request: str) -> tuple[object, str]:
    first = generate(request)
    ok, payload = try_parse_model_json(first)
    if ok:
        return payload, first
    second = generate(build_repair_prompt(first))
    repaired, payload = try_parse_model_json(second)
    if repaired:
        return payload, second
    raise SchemaRepairError(2)


def _telemetry(
    call: RouterCallInput,
    route: RouteDecision,
    request: str,
    raw: str,
    latency_ms: int,
) -> LlmTelemetryRecord:
    tokens_in = estimate_tokens(request)
    tokens_out = estimate_tokens(raw)
    cache_read = tokens_in if route.prompt_cache else 0
    return build_llm_telemetry(
        request,
        call.purpose,
        route.model_id,
        tokens_in,
        tokens_out,
        cache_read,
        call.call_cost_usd,
        latency_ms,
        "ok",
    )
