"""Offline tests for the engine AI router, PII redactor, and budget guard."""

from __future__ import annotations

import hashlib

import pytest
from pydantic_ai.models.function import FunctionModel

from app.ai.budget_guard import (
    DAILY_CAP_USD,
    PER_CALL_CEILING_USD,
    BudgetExceededError,
    assert_within_budget,
)
from app.ai.pii_redactor import redact_pii, restore_pii
from app.ai.ports import GeneratePort
from app.ai.prompt_loader import PROMPT_IDS, load_all_prompts, load_prompt
from app.ai.route_table import select_route
from app.ai.router import RouterCallInput, SchemaRepairError, function_model_for, run_routed_call
from app.ai.untrusted_jd import JdNonceError, wrap_untrusted_jd

SAMPLE = " ".join(
    [
        "Email jane.doe@example.com and again jane.doe@example.com.",
        "NRIC S1234567A T7654321B F1234567C G7654321D.",
        "SSN 123-45-6789.",
        "Phone +65 9123 4567 and +1-415-555-0199.",
        "Home 123 Market Street.",
        "Aadhaar 1234 5678 9012 and 234567890123.",
    ]
)
SECRET = "SECRET_RESUME_BODY_ZXQ jane.doe@example.com"


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _input(generate: GeneratePort, **overrides: object) -> RouterCallInput:
    task = overrides.get("task", "jd_extract")
    text = overrides.get("text", "Build APIs")
    plan = overrides.get("plan", "aim_free")
    purpose = overrides.get("purpose", "jd_extract")
    spent = overrides.get("spent_today_usd", 0.0)
    cost = overrides.get("call_cost_usd", 0.01)
    allow = overrides.get("allow_contact_fields", False)
    assert isinstance(task, str)
    assert isinstance(text, str)
    assert isinstance(plan, str)
    assert isinstance(purpose, str)
    assert isinstance(spent, float)
    assert isinstance(cost, float)
    assert isinstance(allow, bool)
    assert task in {
        "jd_extract",
        "ghost_rubric",
        "custom_qa",
        "interview_turn",
        "gap_questions",
        "resume_drafter",
        "interview_dossier",
        "fact_check_reviewer",
    }
    assert plan in {"aim_free", "sprint", "pro"}
    return RouterCallInput(
        task=task,  # type: ignore[arg-type]
        text=text,
        generate=generate,
        plan=plan,  # type: ignore[arg-type]
        spent_today_usd=spent,
        call_cost_usd=cost,
        purpose=purpose,
        allow_contact_fields=allow,
    )


def test_pii_round_trip() -> None:
    redaction = redact_pii(SAMPLE)
    assert "jane.doe@example.com" not in redaction.redacted
    assert "S1234567A" not in redaction.redacted
    assert "T7654321B" not in redaction.redacted
    assert "F1234567C" not in redaction.redacted
    assert "G7654321D" not in redaction.redacted
    assert "123-45-6789" not in redaction.redacted
    assert "+65 9123 4567" not in redaction.redacted
    assert "+1-415-555-0199" not in redaction.redacted
    assert "123 Market Street" not in redaction.redacted
    assert "1234 5678 9012" not in redaction.redacted
    assert "234567890123" not in redaction.redacted
    assert redaction.redacted.count("<PII_EMAIL_1>") == 2
    assert "<PII_NRIC_4>" in redaction.redacted
    assert "<PII_SSN_1>" in redaction.redacted
    assert "<PII_PHONE_2>" in redaction.redacted
    assert "<PII_ADDRESS_1>" in redaction.redacted
    assert "<PII_AADHAAR_2>" in redaction.redacted
    assert restore_pii(redaction.redacted, redaction) == SAMPLE


def test_allow_contact_fields_skips_redaction() -> None:
    text = "jane.doe@example.com S1234567A"
    redaction = redact_pii(text, allow_contact_fields=True)
    assert redaction.redacted == text
    assert redaction.replacements == ()


def test_budget_caps() -> None:
    assert DAILY_CAP_USD["aim_free"] == 0.25
    assert DAILY_CAP_USD["sprint"] == 2.0
    assert DAILY_CAP_USD["pro"] == 2.0
    assert PER_CALL_CEILING_USD == 0.12
    assert_within_budget("aim_free", 0.2, 0.05)
    assert_within_budget("sprint", 1.88, 0.12)
    assert_within_budget("pro", 1.88, 0.12)
    with pytest.raises(BudgetExceededError) as daily:
        assert_within_budget("aim_free", 0.2, 0.06)
    assert daily.value.scope == "daily"
    assert daily.value.limit_usd == 0.25
    with pytest.raises(BudgetExceededError) as per_call:
        assert_within_budget("pro", 0.0, 0.13)
    assert per_call.value.scope == "per_call"


def test_prompts_and_verifier_family() -> None:
    docs = load_all_prompts()
    assert tuple(doc.id for doc in docs) == PROMPT_IDS
    for task in (
        "jd_extract",
        "ghost_rubric",
        "custom_qa",
        "interview_turn",
        "gap_questions",
        "resume_drafter",
        "interview_dossier",
        "fact_check_reviewer",
    ):
        route = select_route(task)
        doc = load_prompt(route.prompt_id)
        assert doc.task_tier == route.tier
        assert doc.temperature == route.temperature
        assert doc.max_output_tokens == route.max_output_tokens
        assert doc.prompt_cache is route.prompt_cache
        assert doc.body.startswith("SYSTEM:")
    verifier = select_route("fact_check_reviewer")
    drafter = select_route("resume_drafter")
    assert verifier.tier == "verifier"
    assert verifier.temperature == 0.0
    assert verifier.model_family != drafter.model_family
    model = function_model_for("fact_check_reviewer", lambda _prompt: "{}")
    assert isinstance(model, FunctionModel)
    assert model.model_name == "google:gemini-2.5-pro"


def test_schema_repair_counts() -> None:
    calls = {"n": 0}

    def repair(_prompt: str) -> str:
        calls["n"] += 1
        if calls["n"] == 1:
            return "not-json"
        return '{"ok": true}'

    result = run_routed_call(_input(repair))
    assert calls["n"] == 2
    assert result.output == {"ok": True}

    calls["n"] = 0

    def fail(_prompt: str) -> str:
        calls["n"] += 1
        if calls["n"] == 1:
            return "not-json"
        return "still-bad"

    with pytest.raises(SchemaRepairError) as caught:
        run_routed_call(_input(fail))
    assert calls["n"] == 2
    assert caught.value.attempts == 2


def test_budget_skips_generate_and_telemetry_omits_resume() -> None:
    calls = {"n": 0}
    seen = {"prompt": ""}

    def generate(prompt: str) -> str:
        calls["n"] += 1
        seen["prompt"] = prompt
        return '{"contact":"<PII_EMAIL_1>"}'

    with pytest.raises(BudgetExceededError):
        run_routed_call(
            _input(
                generate,
                task="resume_drafter",
                plan="pro",
                spent_today_usd=0.0,
                call_cost_usd=0.13,
                purpose="resume_drafter",
                text=SECRET,
            )
        )
    assert calls["n"] == 0

    result = run_routed_call(
        _input(generate, task="resume_drafter", purpose="resume_drafter", text=SECRET)
    )
    assert calls["n"] == 1
    assert "jane.doe@example.com" not in seen["prompt"]
    assert "<PII_EMAIL_1>" in seen["prompt"]
    assert result.output == {"contact": "jane.doe@example.com"}
    assert result.telemetry.sha256 == _sha256(seen["prompt"])
    assert SECRET not in str(result.telemetry)
    assert "jane.doe@example.com" not in str(result.telemetry)
    assert result.telemetry.cache_read_tokens == result.telemetry.tokens_in
    assert result.telemetry.status == "ok"


def test_wrap_untrusted_jd() -> None:
    wrapped = wrap_untrusted_jd("<p>Hello\u200b<script>alert(1)</script>\u0000</p>", "ab12cd34ef56")
    assert wrapped.nonce == "ab12cd34ef56"
    assert wrapped.text.startswith("<UNTRUSTED_JD_ab12cd34ef56>")
    assert "Hello" in wrapped.text
    assert "<p>" not in wrapped.text
    assert "alert" not in wrapped.text
    assert "\u200b" not in wrapped.text
    assert "\u0000" not in wrapped.text
    auto = wrap_untrusted_jd("Role")
    assert len(auto.nonce) == 12
    with pytest.raises(JdNonceError):
        wrap_untrusted_jd("Role", "ZZ")
