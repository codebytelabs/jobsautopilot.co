"""Truth-node confirm/reject against an injected ledger."""

from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.interview.ledger import MemoryLedger, TenantMismatch

router = APIRouter()
LEDGER = MemoryLedger()


class ConfirmBody(BaseModel):
    user_id: str
    node_id: str


@router.post("/internal/truth-nodes/confirm")
def confirm_node(body: ConfirmBody) -> JSONResponse:
    try:
        stored = LEDGER.confirm(body.user_id, body.node_id)
    except TenantMismatch:
        return JSONResponse({"error": "tenant_mismatch"}, status_code=403)
    payload = {
        "id": stored.node["id"],
        "status": stored.node["status"],
        "confirmed_at": stored.confirmed_at,
    }
    return JSONResponse(payload, status_code=200)
