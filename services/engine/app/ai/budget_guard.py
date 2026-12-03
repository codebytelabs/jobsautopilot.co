"""Per-user daily cap and per-call ceiling."""

from __future__ import annotations

from typing import Literal

BudgetPlan = Literal["aim_free", "sprint", "pro"]
BudgetScope = Literal["daily", "per_call"]
PER_CALL_CEILING_USD = 0.12
DAILY_CAP_USD: dict[BudgetPlan, float] = {
    "aim_free": 0.25,
    "sprint": 2.0,
    "pro": 2.0,
}
_MICRO = 1_000_000


class BudgetExceededError(Exception):
    """Spend would pass the daily cap or the per-call ceiling."""

    scope: BudgetScope
    limit_usd: float
    attempted_usd: float

    def __init__(self, scope: BudgetScope, limit_usd: float, attempted_usd: float) -> None:
        super().__init__(f"Budget exceeded ({scope})")
        self.scope = scope
        self.limit_usd = limit_usd
        self.attempted_usd = attempted_usd


def assert_within_budget(plan: BudgetPlan, spent_today_usd: float, call_cost_usd: float) -> None:
    call = usd_to_micro(call_cost_usd)
    if call > usd_to_micro(PER_CALL_CEILING_USD):
        raise BudgetExceededError("per_call", PER_CALL_CEILING_USD, call_cost_usd)
    cap = DAILY_CAP_USD[plan]
    if usd_to_micro(spent_today_usd) + call > usd_to_micro(cap):
        raise BudgetExceededError("daily", cap, spent_today_usd + call_cost_usd)


def usd_to_micro(usd: float) -> int:
    return round(usd * _MICRO)
