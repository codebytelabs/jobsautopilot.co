"""In-memory truth ledger with a tenant check. Tests do not open Postgres."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

from app.interview.gap_analyzer import TruthNode


class TenantMismatch(Exception):
    """Caller tried to edit another tenant's node."""


@dataclass
class StoredNode:
    node: TruthNode
    confirmed_at: str | None = None
    needs_reverify: bool = False


class MemoryLedger:
    def __init__(self) -> None:
        self.nodes: dict[str, StoredNode] = {}

    def add(self, node: TruthNode) -> StoredNode:
        stored = StoredNode(node=node)
        self.nodes[node["id"]] = stored
        return stored

    def confirm(self, user_id: str, node_id: str) -> StoredNode:
        stored = self._owned(user_id, node_id)
        stored.node["status"] = "confirmed"
        stored.confirmed_at = datetime.now(UTC).isoformat()
        return stored

    def reject(self, user_id: str, node_id: str) -> StoredNode:
        stored = self._owned(user_id, node_id)
        stored.node["status"] = "rejected"
        stored.needs_reverify = True
        return stored

    def _owned(self, user_id: str, node_id: str) -> StoredNode:
        stored = self.nodes.get(node_id)
        if stored is None or stored.node["user_id"] != user_id:
            raise TenantMismatch(node_id)
        return stored
