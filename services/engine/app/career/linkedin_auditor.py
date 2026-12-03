"""Deterministic 14-point LinkedIn profile audit — zero HTTP."""

from __future__ import annotations

import re

CRITERIA_KEYS: tuple[str, ...] = (
    "headline_present",
    "headline_length",
    "quantified_bullet",
    "about_section",
    "about_hook",
    "skills_section",
    "skills_count",
    "custom_url_slug",
    "experience_section",
    "education_section",
    "date_ranges",
    "action_verbs",
    "truth_consistency",
    "location_or_open",
)


def audit_profile(profile_text: str, truth_text: str = "") -> dict[str, object]:
    text = profile_text or ""
    lower = text.lower()
    scores = {key: _score_one(key, text, lower, truth_text) for key in CRITERIA_KEYS}
    total = sum(int(v["passed"]) for v in scores.values())
    fixes = [f["fix"] for f in scores.values() if not f["passed"] and f.get("fix")]
    return {"score": total, "max_score": 14, "criteria": scores, "fix_cards": fixes}


def _score_one(key: str, text: str, lower: str, truth: str) -> dict[str, object]:
    checks: dict[str, tuple[bool, str]] = {
        "headline_present": (bool(re.search(r"(?m)^headline[:\s]", lower)), "Add a clear headline line."),
        "headline_length": (_headline_words(text), "Headline should be 5–18 words."),
        "quantified_bullet": (bool(re.search(r"\d+%|\d+\s*(k|m|users|revenue)", lower)), "Add a metric bullet."),
        "about_section": (len(_section(lower, "about")) > 80, "Expand the About section."),
        "about_hook": (_about_hook(lower), "Open About with a one-line hook."),
        "skills_section": ("skills" in lower, "List a Skills section."),
        "skills_count": (len(re.findall(r"(?m)^[-•]\s+\w+", text)) >= 3, "List at least 3 skills."),
        "custom_url_slug": ("/in/" in lower and "linkedin.com/in/" in lower, "Use a custom /in/slug URL."),
        "experience_section": ("experience" in lower, "Include Experience."),
        "education_section": ("education" in lower, "Include Education."),
        "date_ranges": (bool(re.search(r"\b(20\d{2}|19\d{2})\b", text)), "Show year ranges on roles."),
        "action_verbs": (bool(re.search(r"\b(led|built|shipped|grew|reduced)\b", lower)), "Lead bullets with verbs."),
        "truth_consistency": (_truth_overlap(lower, truth), "Align claims with your Truth Ledger."),
        "location_or_open": (
            bool(re.search(r"\b(singapore|remote|open to)\b", lower)),
            "State location or openness.",
        ),
    }
    passed, fix = checks[key]
    return {"passed": passed, "fix": fix if not passed else ""}


def _headline_words(text: str) -> bool:
    m = re.search(r"(?im)^headline[:\s]+(.+)$", text)
    if not m:
        return False
    words = m.group(1).split()
    return 5 <= len(words) <= 18


def _section(lower: str, name: str) -> str:
    m = re.search(rf"{name}[:\s]+([\s\S]+?)(?:\n[A-Z][a-z]+[:\s]|$)", lower)
    return m.group(1) if m else ""


def _about_hook(lower: str) -> bool:
    about = _section(lower, "about")
    first = about.strip().split("\n")[0] if about else ""
    return len(first.split()) >= 6


def _truth_overlap(lower: str, truth: str) -> bool:
    if not truth.strip():
        return True
    tokens = [t for t in re.findall(r"[a-z]{4,}", truth.lower()) if t in lower]
    return len(tokens) >= 2