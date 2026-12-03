"""Interview dossier builder — drops bullets citing unconfirmed truth nodes."""

from __future__ import annotations


def build_dossier(
    questions: list[dict[str, object]],
    confirmed_ids: set[str],
) -> dict[str, object]:
    lines: list[str] = ["# Interview prep dossier", ""]
    used: set[str] = set()
    for block in questions:
        q = str(block.get("question", "Question"))
        lines.append(f"## {q}")
        bullets = block.get("answers") or []
        if not isinstance(bullets, list):
            bullets = []
        for raw in bullets:
            if not isinstance(raw, dict):
                continue
            cited = _cited_ids(raw)
            if not cited.issubset(confirmed_ids):
                continue
            text = str(raw.get("text", "")).strip()
            if not text:
                continue
            lines.append(f"- {text} {_cite_suffix(cited)}")
            used.update(cited)
        lines.append("")
    return {"markdown": "\n".join(lines).strip(), "truth_node_ids": sorted(used)}


def _cited_ids(raw: dict[str, object]) -> set[str]:
    ids = raw.get("truth_node_ids") or []
    if not isinstance(ids, list):
        return set()
    return {str(x) for x in ids if str(x).strip()}


def _cite_suffix(cited: set[str]) -> str:
    if not cited:
        return ""
    joined = ", ".join(sorted(cited))
    return f"[`{joined}`]"