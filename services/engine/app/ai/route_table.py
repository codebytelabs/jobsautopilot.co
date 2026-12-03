"""Task to model route table. Selection is data; calls are injected."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

TaskName = Literal[
    "jd_extract",
    "ghost_rubric",
    "custom_qa",
    "interview_turn",
    "gap_questions",
    "resume_drafter",
    "interview_dossier",
    "fact_check_reviewer",
]
ModelFamily = Literal["google", "anthropic", "openai"]
TaskTier = Literal["budget", "frontier", "verifier"]
PromptId = Literal[
    "jd-extract",
    "onboarding-interview",
    "resume-drafter",
    "fact-check-reviewer",
    "gap-questions",
    "ats-custom-qa",
    "ghost-specificity",
    "interview-dossier",
]

TIER_MODEL_IDS: dict[TaskTier, tuple[str, ...]] = {
    "budget": ("gemini-2.5-flash", "claude-3-5-haiku-latest", "gpt-4o-mini"),
    "frontier": ("claude-sonnet-4-5-20250929", "gpt-5"),
    "verifier": ("gemini-2.5-pro", "gpt-4.1"),
}


@dataclass(frozen=True, slots=True)
class RouteDecision:
    task: TaskName
    tier: TaskTier
    prompt_id: PromptId
    model_family: ModelFamily
    model_id: str
    temperature: float
    max_output_tokens: int
    prompt_cache: bool


def _route(
    tier: TaskTier,
    prompt_id: PromptId,
    model_family: ModelFamily,
    model_id: str,
    temperature: float,
    max_output_tokens: int,
    prompt_cache: bool,
) -> tuple[TaskTier, PromptId, ModelFamily, str, float, int, bool]:
    return (tier, prompt_id, model_family, model_id, temperature, max_output_tokens, prompt_cache)


_ROWS: dict[TaskName, tuple[TaskTier, PromptId, ModelFamily, str, float, int, bool]] = {
    "jd_extract": _route("budget", "jd-extract", "google", "gemini-2.5-flash", 0.0, 1200, False),
    "ghost_rubric": _route(
        "budget", "ghost-specificity", "google", "gemini-2.5-flash", 0.0, 500, False
    ),
    "custom_qa": _route(
        "budget", "ats-custom-qa", "anthropic", "claude-3-5-haiku-latest", 0.1, 1400, True
    ),
    "interview_turn": _route(
        "budget", "onboarding-interview", "anthropic", "claude-3-5-haiku-latest", 0.2, 900, True
    ),
    "gap_questions": _route(
        "budget", "gap-questions", "google", "gemini-2.5-flash", 0.2, 800, False
    ),
    "resume_drafter": _route(
        "frontier", "resume-drafter", "anthropic", "claude-sonnet-4-5-20250929", 0.15, 3200, True
    ),
    "interview_dossier": _route(
        "frontier", "interview-dossier", "anthropic", "claude-sonnet-4-5-20250929", 0.25, 2800, True
    ),
    "fact_check_reviewer": _route(
        "verifier", "fact-check-reviewer", "google", "gemini-2.5-pro", 0.0, 1800, False
    ),
}


def select_route(task: TaskName) -> RouteDecision:
    tier, prompt_id, family, model_id, temperature, max_tokens, prompt_cache = _ROWS[task]
    return RouteDecision(
        task=task,
        tier=tier,
        prompt_id=prompt_id,
        model_family=family,
        model_id=model_id,
        temperature=temperature,
        max_output_tokens=max_tokens,
        prompt_cache=prompt_cache,
    )
