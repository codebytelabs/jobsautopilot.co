"""POST /internal/interview/turn. Parent mounts this router."""

from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from app.interview.engine import advance_turn, sse_frames

router = APIRouter()


class TurnBody(BaseModel):
    message: str = ""
    turn_index: int = Field(ge=0, le=8)


@router.post("/internal/interview/turn")
def interview_turn(body: TurnBody) -> PlainTextResponse:
    result = advance_turn(body.turn_index, body.message)
    return PlainTextResponse(sse_frames(result), media_type="text/event-stream")
