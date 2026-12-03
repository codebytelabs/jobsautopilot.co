"""POST /internal/jobs/import. DNS lookup is injected. Parent mounts the router."""

from __future__ import annotations

from collections.abc import Callable

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.ingestion.url_importer import ImportRejected, Resolver, import_job

router = APIRouter()
_RESOLVE: Resolver | None = None


class ImportBody(BaseModel):
    url: str | None = None
    text: str | None = None


def set_import_resolver(resolve: Resolver | None) -> None:
    global _RESOLVE
    _RESOLVE = resolve


@router.post("/internal/jobs/import")
def import_posted_job(body: ImportBody) -> JSONResponse:
    try:
        decision = import_job(url=body.url, text=body.text, resolve=_resolver())
    except ImportRejected as exc:
        return JSONResponse({"error": exc.message}, status_code=exc.status)
    return JSONResponse(
        {"source": decision.source, "text": decision.text, "apply_tier": decision.apply_tier},
        status_code=200,
    )


def _resolver() -> Resolver:
    if _RESOLVE is None:
        return _refuse_live_dns
    return _RESOLVE


def _refuse_live_dns(_host: str) -> list[str]:
    raise ImportRejected(400, "Live DNS is disabled in this process.")


def resolver_type() -> Callable[[str], list[str]]:
    return _refuse_live_dns
