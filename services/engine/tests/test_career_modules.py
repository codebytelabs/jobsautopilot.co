"""Career module verification — JA-023."""

from __future__ import annotations

import pytest

from app.career.dossier_service import build_dossier
from app.career.linkedin_auditor import CRITERIA_KEYS, audit_profile
from app.career.offer_calculator import annual_gross, compare_offers, yearly_net_estimate
from app.career.skill_gap_analyzer import top_missing_skills


def test_dossier_drops_unconfirmed_truth_id() -> None:
    questions = [
        {
            "question": "Behavioral",
            "answers": [
                {"text": "Shipped payments", "truth_node_ids": ["tn-ok"]},
                {"text": "Fabricated win", "truth_node_ids": ["tn-bad"]},
            ],
        }
    ]
    out = build_dossier(questions, {"tn-ok"})
    md = str(out["markdown"])
    assert "Shipped payments" in md
    assert "Fabricated win" not in md
    assert out["truth_node_ids"] == ["tn-ok"]


def test_offer_compare_gulf_beats_europe() -> None:
    gross = {"base": 120_000.0, "bonus": 0.0, "sign_on": 0.0, "rsu_4yr": 0.0}
    eur = yearly_net_estimate("EUR", **gross)
    aed = yearly_net_estimate("AED", **gross)
    sar = yearly_net_estimate("SAR", **gross)
    sgd = yearly_net_estimate("SGD", **gross)
    assert float(aed["annual_net_estimate"]) > float(eur["annual_net_estimate"])
    assert float(sar["annual_net_estimate"]) > float(eur["annual_net_estimate"])
    assert float(sgd["annual_net_estimate"]) < float(aed["annual_net_estimate"])


def test_rsu_even_vest_adds_quarter_per_year() -> None:
    base_only = annual_gross(100_000, 0, 0, 0)
    with_rsu = annual_gross(100_000, 0, 0, 80_000)
    assert with_rsu - base_only == 20_000


def test_compare_offers_caps_at_three() -> None:
    one = {"currency": "USD", "base": 100_000, "bonus": 10_000, "sign_on": 5_000, "rsu_4yr": 40_000}
    rows = compare_offers([one])
    assert len(rows) == 1
    assert rows[0]["currency"] == "USD"
    with pytest.raises(ValueError, match="at most 3"):
        compare_offers([one, one, one, one])


def test_linkedin_audit_has_fourteen_criteria() -> None:
    text = (
        "Headline: Senior engineer building payments for 2M users\n"
        "About: Hook line here with enough words to pass length gates\n"
        "Skills:\n- Go\n- Postgres\n- Payments\n"
        "Experience: Led platform 2020-2024\nEducation: BSc 2016\n"
        "linkedin.com/in/jane-doe\nSingapore\n"
    )
    out = audit_profile(text, "payments platform")
    assert len(CRITERIA_KEYS) == 14
    assert out["max_score"] == 14
    assert int(out["score"]) >= 8


def test_skill_gap_top_five() -> None:
    jobs = [
        {"missing_skills": ["rust", "kafka", "rust"]},
        {"missing_skills": ["kafka", "graphql"]},
        {"missing_skills": ["rust"]},
    ]
    top = top_missing_skills(jobs)
    assert top[0]["skill"] == "rust"
    assert len(top) <= 5