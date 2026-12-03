"""Versioned prompt files. Prose stays on disk."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

PROMPT_IDS: tuple[str, ...] = (
    "jd-extract",
    "onboarding-interview",
    "resume-drafter",
    "fact-check-reviewer",
    "gap-questions",
    "ats-custom-qa",
    "ghost-specificity",
    "interview-dossier",
)


class PromptLoadError(Exception):
    """A versioned prompt file is missing or its frontmatter is invalid."""


@dataclass(frozen=True, slots=True)
class PromptDocument:
    id: str
    version: str
    task_tier: str
    temperature: float
    max_output_tokens: int
    prompt_cache: bool
    tools_enabled: bool
    body: str


_CACHE: dict[str, PromptDocument] = {}
_REQUIRED = (
    "id",
    "version",
    "task_tier",
    "temperature",
    "max_output_tokens",
    "prompt_cache",
    "tools_enabled",
)
_FRONT = re.compile(r"^---\r?\n([\s\S]*?)\r?\n---\r?\n?")


def load_prompt(prompt_id: str) -> PromptDocument:
    cached = _CACHE.get(prompt_id)
    if cached is not None:
        return cached
    path = prompts_dir() / f"{prompt_id}.v1.md"
    doc = parse_prompt(prompt_id, path.read_text(encoding="utf-8"))
    _CACHE[prompt_id] = doc
    return doc


def load_all_prompts() -> tuple[PromptDocument, ...]:
    return tuple(load_prompt(prompt_id) for prompt_id in PROMPT_IDS)


def prompts_dir() -> Path:
    for parent in Path(__file__).resolve().parents:
        candidate = parent / "packages" / "ai" / "prompts" / "v1"
        if candidate.is_dir():
            return candidate
    raise PromptLoadError("prompt directory not found")


def parse_prompt(expected_id: str, raw: str) -> PromptDocument:
    match = _FRONT.match(raw)
    block = None if match is None else match.group(1)
    if match is None or block is None:
        raise PromptLoadError("missing frontmatter")
    meta = _parse_meta(block)
    _require_keys(meta)
    if meta["id"] != expected_id:
        raise PromptLoadError(f"prompt id {meta['id']}")
    return PromptDocument(
        id=expected_id,
        version=meta["version"],
        task_tier=_tier(meta["task_tier"]),
        temperature=_number(meta["temperature"], "temperature"),
        max_output_tokens=_integer(meta["max_output_tokens"]),
        prompt_cache=_boolean(meta["prompt_cache"], "prompt_cache"),
        tools_enabled=_boolean(meta["tools_enabled"], "tools_enabled"),
        body=raw[match.end() :],
    )


def _parse_meta(block: str) -> dict[str, str]:
    meta: dict[str, str] = {}
    for line in block.split("\n"):
        trimmed = line.strip()
        if trimmed == "":
            continue
        key, sep, value = trimmed.partition(":")
        if sep == "" or key == "":
            raise PromptLoadError("bad frontmatter line")
        meta[key.strip()] = value.strip()
    return meta


def _require_keys(meta: dict[str, str]) -> None:
    for key in _REQUIRED:
        if meta.get(key, "") == "":
            raise PromptLoadError(f"missing frontmatter {key}")


def _tier(value: str) -> str:
    if value in ("budget", "frontier", "verifier"):
        return value
    raise PromptLoadError(f"invalid task_tier {value}")


def _number(value: str, key: str) -> float:
    try:
        return float(value)
    except ValueError as exc:
        raise PromptLoadError(f"invalid {key}") from exc


def _integer(value: str) -> int:
    if not value.isdigit():
        raise PromptLoadError("invalid max_output_tokens")
    return int(value)


def _boolean(value: str, key: str) -> bool:
    if value == "true":
        return True
    if value == "false":
        return False
    raise PromptLoadError(f"invalid {key}")
