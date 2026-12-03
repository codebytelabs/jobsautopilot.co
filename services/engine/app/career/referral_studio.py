"""Warm referral copy from verified achievement text — no scraping."""

from __future__ import annotations


def draft_referral(
    contact_name: str,
    company: str,
    achievements: list[str],
    role_title: str,
) -> dict[str, str]:
    name = contact_name.strip() or "there"
    proof = achievements[0] if achievements else "a verified outcome from my ledger"
    body = (
        f"Hi {name},\n\n"
        f"I'm exploring the {role_title} role at {company}. "
        f"We overlapped before — would you be open to a warm intro? "
        f"Happy to share context; one verified highlight: {proof}.\n\nThank you."
    )
    return {"subject": f"Warm intro request — {role_title} at {company}", "body": body}