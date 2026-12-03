"""JobsAutopilot model router, PII redactor, and cost guard."""

from app.ai.budget_guard import (
    DAILY_CAP_USD,
    PER_CALL_CEILING_USD,
    BudgetExceededError,
    assert_within_budget,
)
from app.ai.pii_redactor import redact_pii, restore_pii
from app.ai.prompt_loader import load_all_prompts, load_prompt
from app.ai.route_table import select_route
from app.ai.router import SchemaRepairError, function_model_for, run_routed_call
from app.ai.untrusted_jd import wrap_untrusted_jd

__all__ = [
    "DAILY_CAP_USD",
    "PER_CALL_CEILING_USD",
    "BudgetExceededError",
    "SchemaRepairError",
    "assert_within_budget",
    "function_model_for",
    "load_all_prompts",
    "load_prompt",
    "redact_pii",
    "restore_pii",
    "run_routed_call",
    "select_route",
    "wrap_untrusted_jd",
]
