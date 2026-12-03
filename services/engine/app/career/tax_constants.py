"""ESTIMATE tax/CPF rates — keep equal to apps/web/src/components/career/offer-math.ts."""

from __future__ import annotations

from typing import Final

CURRENCIES: Final[tuple[str, ...]] = (
    "USD",
    "GBP",
    "EUR",
    "SGD",
    "AUD",
    "INR",
    "AED",
    "SAR",
)

# Named ESTIMATE effective income-tax fractions (not advice).
INCOME_TAX_ESTIMATE: Final[dict[str, float]] = {
    "USD": 0.28,
    "GBP": 0.32,
    "EUR": 0.35,
    "SGD": 0.11,
    "AUD": 0.33,
    "INR": 0.30,
    "AED": 0.0,
    "SAR": 0.0,
}

# Simple ESTIMATE CPF employee rate applied to annual gross (SGD only).
CPF_EMPLOYEE_ESTIMATE_SGD: Final[float] = 0.20