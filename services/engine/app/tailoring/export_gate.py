"""Map an unverified claim set to the export block the database already raises."""

from __future__ import annotations

from dataclasses import dataclass

EXPORT_BLOCKED = "EXPORT_BLOCKED_UNVERIFIED_CLAIM"
ALLOWED = {"confirmed", "edited"}


@dataclass(frozen=True, slots=True)
class Claim:
    verified: bool
    truth_node_ids: tuple[str, ...]
    fact_status: str


@dataclass(frozen=True, slots=True)
class ExportDecision:
    allowed: bool
    code: str
    http_status: int


def decide_export(claims: tuple[Claim, ...]) -> ExportDecision:
    if not claims or any(_blocked(claim) for claim in claims):
        return ExportDecision(False, EXPORT_BLOCKED, 422)
    return ExportDecision(True, "OK", 200)


def _blocked(claim: Claim) -> bool:
    if not claim.verified or not claim.truth_node_ids:
        return True
    return claim.fact_status not in ALLOWED
