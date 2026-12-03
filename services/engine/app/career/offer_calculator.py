"""Deterministic multi-currency offer comparator — no I/O."""

from __future__ import annotations

from app.career.tax_constants import (
    CPF_EMPLOYEE_ESTIMATE_SGD,
    CURRENCIES,
    INCOME_TAX_ESTIMATE,
)

RSU_VEST_YEARS = 4


def annual_gross(base: float, bonus: float, sign_on: float, rsu_4yr: float) -> float:
    rsu_per_year = rsu_4yr / RSU_VEST_YEARS if RSU_VEST_YEARS else 0.0
    return base + bonus + sign_on + rsu_per_year


def yearly_net_estimate(
    currency: str,
    base: float,
    bonus: float,
    sign_on: float,
    rsu_4yr: float,
) -> dict[str, float | str]:
    code = currency.upper()
    if code not in CURRENCIES:
        msg = f"unsupported currency {currency}"
        raise ValueError(msg)
    gross = annual_gross(base, bonus, sign_on, rsu_4yr)
    tax_rate = INCOME_TAX_ESTIMATE[code]
    cpf_rate = CPF_EMPLOYEE_ESTIMATE_SGD if code == "SGD" else 0.0
    deductions = gross * (tax_rate + cpf_rate)
    net = gross - deductions
    return {
        "currency": code,
        "annual_gross_estimate": round(gross, 2),
        "annual_net_estimate": round(net, 2),
        "income_tax_estimate_label": f"ESTIMATE_{int(tax_rate * 100)}pct",
        "cpf_employee_estimate_label": (
            f"ESTIMATE_CPF_{int(cpf_rate * 100)}pct" if cpf_rate else "none"
        ),
    }


def compare_offers(offers: list[dict[str, float | str]]) -> list[dict[str, float | str]]:
    if len(offers) > 3:
        msg = "at most 3 offers"
        raise ValueError(msg)
    out: list[dict[str, float | str]] = []
    for item in offers:
        out.append(
            yearly_net_estimate(
                str(item["currency"]),
                float(item["base"]),
                float(item.get("bonus", 0)),
                float(item.get("sign_on", 0)),
                float(item.get("rsu_4yr", 0)),
            )
        )
    return out