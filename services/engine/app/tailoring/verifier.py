"""Deterministic 4-lock fact verifier for tailored resume bullets (P0-2 & P0-3)."""

from __future__ import annotations

import re
from dataclasses import dataclass

_NUMBER = re.compile(
    r"(?<![A-Za-z0-9])\d+(?:[.,]\d+)?(?:\+|%|x|k|m|b|ms|s|hrs?|yrs?)?(?![A-Za-z0-9])",
    re.IGNORECASE,
)
_TOKEN = re.compile(
    r"(?<![A-Za-z0-9+#.])(?:[A-Za-z][A-Za-z0-9+#.-]*|\.[A-Za-z][A-Za-z0-9+#.-]*)(?![A-Za-z0-9+#.])"
)
_BRACKET_TAG = re.compile(r"\[.*?:.*?\]")
_ALPHA_WORD = re.compile(r"^[a-z]+$")
_BANNED = (
    "world-class",
    "best-in-class",
    "unparalleled",
    "visionary",
    "synergy",
    "guru",
    "rockstar",
    "ninja",
)
_STOP = frozenset({
    "a", "an", "the", "and", "or", "of", "to", "in", "for", "with", "on", "at",
    "by", "from", "as", "across", "through", "via", "into", "over", "during",
    "while", "within",
})
SHORT_TECH_TOKENS = frozenset({
    "c", "r", "go", "ai", "ml", "dl", "ui", "ux", "qa", "ci", "cd", "db", "os",
    "ip", "v8", "s3", "ec2", "js", "ts", "py", "rb", "kt", "rs", "c#", "f#",
    "c++", ".net",
})
VERB_SCOPE_RUNGS: dict[str, int] = {
    "assisted": 0, "supported": 0, "helped": 0, "shadowed": 0, "aided": 0,
    "contributed": 1, "participated": 1, "collaborated": 1, "paired": 1,
    "maintained": 1, "updated": 1, "tested": 1,
    "built": 2, "developed": 2, "implemented": 2, "engineered": 2,
    "shipped": 2, "delivered": 2, "wrote": 2, "created": 2, "deployed": 2,
    "automated": 2, "integrated": 2, "migrated": 2, "optimized": 2,
    "optimised": 2, "reduced": 2, "cut": 2, "improved": 2, "scaled": 2,
    "owned": 3, "designed": 3, "architected": 3, "authored": 3,
    "established": 3, "hardened": 3, "refactored": 3,
    "led": 4, "managed": 4, "spearheaded": 4, "directed": 4, "headed": 4,
    "mentored": 4, "founded": 4, "orchestrated": 4, "oversaw": 4,
}


@dataclass(frozen=True, slots=True)
class LockResult:
    passed: bool
    failures: tuple[str, ...]


def verify_bullet(bullet: str, cited_facts: tuple[str, ...]) -> LockResult:
    failures: list[str] = []
    if not bullet.strip():
        return LockResult(False, ("empty_bullet",))
    _check_hyperbole_and_brackets(bullet, failures)
    _check_numbers(bullet, cited_facts, failures)
    _check_tokens_and_scope(bullet, cited_facts, failures)
    return LockResult(len(failures) == 0, tuple(failures))


def _check_hyperbole_and_brackets(bullet: str, failures: list[str]) -> None:
    lowered = bullet.lower()
    for phrase in _BANNED:
        if phrase in lowered:
            failures.append(phrase)
    for match in _BRACKET_TAG.finditer(bullet):
        failures.append(f"bracket_tag:{match.group(0)}")


def _check_numbers(bullet: str, cited_facts: tuple[str, ...], failures: list[str]) -> None:
    fact_nums = {m.lower() for fact in cited_facts for m in _NUMBER.findall(fact)}
    for match in _NUMBER.findall(bullet):
        if match.lower() not in fact_nums:
            failures.append(match)


def _tokenize_with_position(text: str) -> list[tuple[str, str, bool]]:
    tokens: list[tuple[str, str, bool]] = []
    for match in _TOKEN.finditer(text):
        clean = match.group(0).rstrip(".-")
        norm = clean.lower()
        if not norm:
            continue
        prefix = text[: match.start()]
        is_start = not re.search(r"[A-Za-z0-9]", prefix) or bool(re.search(r"[.!?\n]\s*$", prefix))
        tokens.append((clean, norm, is_start))
    return tokens


def _is_regular_word(raw: str, norm: str, is_start: bool) -> bool:
    if len(norm) < 3 or norm in SHORT_TECH_TOKENS or not _ALPHA_WORD.match(norm):
        return False
    if raw == raw.upper() or (len(raw) > 1 and raw[1:] != raw[1:].lower()):
        return False
    return not (raw[0].isupper() and not is_start)


def _stem_variants(norm: str) -> set[str]:
    variants = {norm}
    if len(norm) < 4 or not _ALPHA_WORD.match(norm):
        return variants
    if norm.endswith("ing") and len(norm) > 5:
        stem = norm[:-3]
        variants.update((stem, stem + "e"))
    elif norm.endswith("ed") and len(norm) > 4:
        variants.update((norm[:-2], norm[:-1]))
    elif norm.endswith("es") and len(norm) > 4:
        variants.update((norm[:-2], norm[:-1]))
    elif norm.endswith("s") and not norm.endswith("ss") and len(norm) >= 4:
        variants.add(norm[:-1])
    return variants


def _check_tokens_and_scope(
    bullet: str,
    cited_facts: tuple[str, ...],
    failures: list[str],
) -> None:
    fact_tokens = [tok for fact in cited_facts for tok in _tokenize_with_position(fact)]
    fact_exact = {norm for _, norm, _ in fact_tokens}
    fact_stems = {
        stem
        for raw, norm, is_start in fact_tokens
        if _is_regular_word(raw, norm, is_start)
        for stem in _stem_variants(norm)
    }
    bullet_tokens = _tokenize_with_position(bullet)
    for raw, norm, is_start in bullet_tokens:
        if norm in _STOP or (len(norm) < 3 and norm not in SHORT_TECH_TOKENS):
            continue
        if norm in fact_exact:
            continue
        if _is_regular_word(raw, norm, is_start) and (_stem_variants(norm) & fact_stems):
            continue
        failures.append(raw)
    _check_verb_scope(bullet_tokens, fact_tokens, failures)


def _check_verb_scope(
    bullet_tokens: list[tuple[str, str, bool]],
    fact_tokens: list[tuple[str, str, bool]],
    failures: list[str],
) -> None:
    fact_rungs = [VERB_SCOPE_RUNGS[norm] for _, norm, _ in fact_tokens if norm in VERB_SCOPE_RUNGS]
    max_fact_rung = max(fact_rungs) if fact_rungs else 2
    bullet_rungs = [
        (VERB_SCOPE_RUNGS[norm], norm)
        for _, norm, _ in bullet_tokens
        if norm in VERB_SCOPE_RUNGS
    ]
    if not bullet_rungs:
        return
    max_bullet_rung, worst_verb = max(bullet_rungs, key=lambda item: item[0])
    if max_bullet_rung > max_fact_rung:
        failures.append(f"scope_inflation:{worst_verb}")


def repair_budget(attempts: int) -> bool:
    """True while another drafter retry is still allowed. Cap is 2."""
    return attempts < 2
