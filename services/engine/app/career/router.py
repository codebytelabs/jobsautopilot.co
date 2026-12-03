"""Career internal API — parent mounts `router`."""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.career.dossier_service import build_dossier
from app.career.linkedin_auditor import audit_profile
from app.career.offer_calculator import compare_offers, yearly_net_estimate
from app.career.referral_studio import draft_referral
from app.career.skill_gap_analyzer import top_missing_skills

router = APIRouter()


class DossierBody(BaseModel):
    questions: list[dict[str, object]] = Field(default_factory=list)
    confirmed_truth_node_ids: list[str] = Field(default_factory=list)


class OfferLine(BaseModel):
    currency: str
    base: float
    bonus: float = 0
    sign_on: float = 0
    rsu_4yr: float = 0


class OffersBody(BaseModel):
    offers: list[OfferLine] = Field(default_factory=list, max_length=3)


class LinkedInBody(BaseModel):
    profile_text: str = ""
    truth_text: str = ""


class SkillBody(BaseModel):
    jobs: list[dict[str, object]] = Field(default_factory=list)


class ReferralBody(BaseModel):
    contact_name: str = ""
    company: str = ""
    role_title: str = ""
    achievements: list[str] = Field(default_factory=list)


@router.post("/internal/career/dossier")
def career_dossier(body: DossierBody) -> dict[str, object]:
    confirmed = set(body.confirmed_truth_node_ids)
    return build_dossier(body.questions, confirmed)


@router.post("/internal/career/offer-compare")
def career_offer_compare(body: OffersBody) -> dict[str, object]:
    rows = [o.model_dump() for o in body.offers]
    return {"offers": compare_offers(rows)}


@router.post("/internal/career/offer-net")
def career_offer_net(line: OfferLine) -> dict[str, float | str]:
    return yearly_net_estimate(
        line.currency,
        line.base,
        line.bonus,
        line.sign_on,
        line.rsu_4yr,
    )


@router.post("/internal/career/linkedin-audit")
def career_linkedin_audit(body: LinkedInBody) -> dict[str, object]:
    return audit_profile(body.profile_text, body.truth_text)


@router.post("/internal/career/skill-roadmap")
def career_skill_roadmap(body: SkillBody) -> dict[str, object]:
    return {"top_skills": top_missing_skills(body.jobs)}


@router.post("/internal/career/referrals")
def career_referrals(body: ReferralBody) -> dict[str, str]:
    return draft_referral(body.contact_name, body.company, body.achievements, body.role_title)