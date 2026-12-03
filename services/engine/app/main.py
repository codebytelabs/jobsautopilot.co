"""FastAPI entrypoint for the JobsAutopilot Python engine."""

import logging
import os
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from typing import Literal

import structlog
from fastapi import FastAPI
from pydantic import BaseModel

from app.career.router import router as career_router
from app.routers.interview import router as interview_router
from app.routers.jobs_import import router as jobs_import_router
from app.routers.privacy_purge import router as privacy_router
from app.routers.resumes import router as resumes_router
from app.routers.sponsors import router as sponsors_router
from app.routers.tailor import router as tailor_router
from app.routers.truth_nodes import router as truth_nodes_router


def configure_logging() -> None:
    """Configure structured JSON logging with zero PII exposure."""
    log_level_name = os.getenv("LOG_LEVEL", "INFO").upper()
    log_level = getattr(logging, log_level_name, logging.INFO)

    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(log_level),
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=True,
    )


configure_logging()
logger = structlog.get_logger("jobsautopilot.engine")


class HealthResponse(BaseModel):
    """Healthcheck response contract for engine readiness probes."""

    status: Literal["ok"]
    service: str
    version: str
    python_version: str
    timestamp_utc: str


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Emit structured lifecycle logs on engine startup and shutdown."""
    logger.info(
        "engine_startup",
        service="jobsautopilot-engine",
        version="0.1.0",
        app_env=os.getenv("APP_ENV", "local"),
    )
    try:
        yield
    finally:
        logger.info("engine_shutdown", service="jobsautopilot-engine")


app = FastAPI(
    title="JobsAutopilot Engine",
    version="0.1.0",
    docs_url="/docs" if os.getenv("APP_ENV", "local") == "local" else None,
    redoc_url=None,
    lifespan=lifespan,
)
app.include_router(resumes_router)
app.include_router(sponsors_router)
app.include_router(interview_router)
app.include_router(truth_nodes_router)
app.include_router(jobs_import_router)
app.include_router(tailor_router)
app.include_router(career_router)
app.include_router(privacy_router)


@app.get("/healthz", response_model=HealthResponse, tags=["ops"])
async def healthz() -> HealthResponse:
    """Return deterministic service readiness payload."""
    now_iso = datetime.now(UTC).isoformat()
    logger.info("healthz_checked", status="ok")
    return HealthResponse(
        status="ok",
        service="jobsautopilot-engine",
        version="0.1.0",
        python_version=f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        timestamp_utc=now_iso,
    )
