"""GDPR / PDPA account purge planning and gated execution."""

from __future__ import annotations

import hashlib
import os
from datetime import datetime, timezone
from typing import Any, Literal, TypedDict

import psycopg
from fastapi import APIRouter
from psycopg import Connection, sql
from pydantic import BaseModel, Field

router = APIRouter()

PURGE_CONFIRM = "DELETE_MY_ACCOUNT"
_PURGE_DELETE_ROUNDS = 32

USER_SCOPED_TABLES: tuple[str, ...] = (
    "profiles",
    "truth_nodes",
    "truth_evidence",
    "user_preferences",
    "job_scores",
    "tailored_documents",
    "resume_claims",
    "applications",
    "application_events",
    "inbound_emails",
    "entitlements",
    "purchases",
    "consents",
    "llm_calls",
)


class PurgeReject(TypedDict):
    ok: Literal[False]
    error: str


class PurgeAuditReceipt(TypedDict):
    email_sha256: str
    timestamp: str
    scope: str


class PurgePlanOk(TypedDict):
    ok: Literal[True]
    r2_prefix: str
    audit_receipt: PurgeAuditReceipt
    user_rows_remaining: int
    planned_tables: tuple[str, ...]


class PurgeExecuteOk(PurgePlanOk):
    deleted: Literal[True]


PurgePlanResult = PurgeReject | PurgePlanOk
PurgeExecuteResult = PurgeReject | PurgeExecuteOk


def purge_plan(confirm: str, email: str, user_id: str) -> PurgePlanResult:
    if confirm != PURGE_CONFIRM:
        return {"ok": False, "error": "CONFIRM_REQUIRED"}
    email_hash = hashlib.sha256(email.encode("utf-8")).hexdigest()
    return {
        "ok": True,
        "r2_prefix": f"users/{user_id}/",
        "audit_receipt": {
            "email_sha256": email_hash,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "scope": "full_account_erasure",
        },
        "user_rows_remaining": 0,
        "planned_tables": USER_SCOPED_TABLES,
    }


def _set_purge_context(cur: Any, user_id: str) -> None:
    cur.execute("SELECT set_config('app.user_id', %s, true)", (user_id,))
    cur.execute("SELECT set_config('app.allow_gdpr_purge', 'true', true)")


def _discover_user_id_tables(cur: Any) -> list[str]:
    cur.execute(
        """
        SELECT DISTINCT c.table_name
        FROM information_schema.columns AS c
        INNER JOIN information_schema.tables AS t
            ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE c.table_schema = 'public'
          AND t.table_type = 'BASE TABLE'
          AND c.column_name = 'user_id'
        ORDER BY c.table_name
        """
    )
    return [str(row[0]) for row in cur.fetchall()]


def _users_table_exists(cur: Any) -> bool:
    cur.execute("SELECT to_regclass('public.users') IS NOT NULL")
    row = cur.fetchone()
    return bool(row and row[0])


def _planned_table_names(user_id_tables: list[str], has_users: bool) -> tuple[str, ...]:
    scoped = [t for t in user_id_tables if t != "users"]
    if has_users:
        return tuple(scoped + ["users"])
    return tuple(scoped)


def _delete_scoped_rows(cur: Any, user_id: str, user_id_tables: list[str]) -> None:
    targets = [t for t in user_id_tables if t != "users"]
    for _ in range(_PURGE_DELETE_ROUNDS):
        deleted_any = False
        for table in targets:
            cur.execute(
                sql.SQL("DELETE FROM {} WHERE user_id = %s").format(sql.Identifier(table)),
                (user_id,),
            )
            if cur.rowcount:
                deleted_any = True
        if not deleted_any:
            break
    cur.execute("DELETE FROM users WHERE id = %s", (user_id,))


def _count_user_rows_remaining(
    cur: Any, user_id: str, user_id_tables: list[str], has_users: bool
) -> int:
    total = 0
    for table in user_id_tables:
        if table == "users":
            continue
        cur.execute(
            sql.SQL("SELECT COUNT(*) FROM {} WHERE user_id = %s").format(sql.Identifier(table)),
            (user_id,),
        )
        total += int(cur.fetchone()[0])
    if has_users:
        cur.execute("SELECT COUNT(*) FROM users WHERE id = %s", (user_id,))
        total += int(cur.fetchone()[0])
    return total


def _audit_receipt(email: str) -> PurgeAuditReceipt:
    return {
        "email_sha256": hashlib.sha256(email.encode("utf-8")).hexdigest(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "scope": "full_account_erasure",
    }


def execute_purge(
    connection: Connection[Any], confirm: str, email: str, user_id: str
) -> PurgeExecuteResult:
    with connection.transaction():
        with connection.cursor() as cur:
            _set_purge_context(cur, user_id)
            if confirm != PURGE_CONFIRM:
                return {"ok": False, "error": "CONFIRM_REQUIRED"}
            user_id_tables = _discover_user_id_tables(cur)
            has_users = _users_table_exists(cur)
            planned = _planned_table_names(user_id_tables, has_users)
            _delete_scoped_rows(cur, user_id, user_id_tables)
            remaining = _count_user_rows_remaining(cur, user_id, user_id_tables, has_users)
            return {
                "ok": True,
                "deleted": True,
                "r2_prefix": f"users/{user_id}/",
                "audit_receipt": _audit_receipt(email),
                "user_rows_remaining": remaining,
                "planned_tables": planned,
            }


class PurgeBody(BaseModel):
    confirm: str = Field(min_length=1)
    email: str = Field(min_length=3)
    user_id: str = Field(min_length=36, max_length=36)


@router.post("/internal/privacy/purge/plan")
def privacy_purge_plan(body: PurgeBody) -> dict[str, Any]:
    plan = purge_plan(body.confirm, body.email, body.user_id)
    if not plan["ok"]:
        return {"ok": False, "error": plan["error"]}
    return dict(plan)


@router.post("/internal/privacy/purge/execute")
def privacy_purge_execute(body: PurgeBody) -> dict[str, Any]:
    if os.environ.get("PURGE_EXECUTE", "").lower() != "true":
        return {"ok": False, "error": "EXECUTE_DISABLED"}
    dsn = os.environ.get("PURGE_DATABASE_URL")
    if not dsn:
        return {"ok": False, "error": "DB_CONNECTION_REQUIRED"}
    return _purge_over_dsn(dsn, body)


def _purge_over_dsn(dsn: str, body: PurgeBody) -> dict[str, Any]:
    with psycopg.connect(dsn) as conn:
        result = execute_purge(conn, body.confirm, body.email, body.user_id)
    return dict(result)