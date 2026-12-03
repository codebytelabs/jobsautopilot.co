"""Bounded interview. Turn 8 always completes."""

from __future__ import annotations

import json
from dataclasses import dataclass

MAX_TURNS = 8


@dataclass(frozen=True, slots=True)
class TurnResult:
    turn_index: int
    is_complete: bool
    reply: str


def advance_turn(turn_index: int, message: str) -> TurnResult:
    nxt = min(MAX_TURNS, turn_index + 1)
    complete = nxt >= MAX_TURNS
    reply = "Noted." if message.strip() else "Add one concrete detail."
    return TurnResult(turn_index=nxt, is_complete=complete, reply=reply)


def sse_frames(result: TurnResult) -> str:
    delta = json.dumps({"text": result.reply})
    done = json.dumps({"is_complete": result.is_complete, "turn_index": result.turn_index})
    return f"event: delta\ndata: {delta}\n\nevent: done\ndata: {done}\n\n"
