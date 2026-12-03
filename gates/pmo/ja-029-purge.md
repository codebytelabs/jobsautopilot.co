# JA-029 live purge

- [x] G1: Disposable user is gone after confirm, and the proof row is not left behind
  CHECK: `uv run pytest services/engine/tests/test_privacy_purge.py -q`
  EXPECT: `3 passed`
  EVIDENCE:
  - `execute_purge()` sets `app.user_id` + `app.allow_gdpr_purge` inside a transaction, discovers `public` tables with `user_id` via `information_schema`, deletes scoped rows (multi-pass for FK order), then `DELETE FROM users WHERE id = …`.
  - Wrong confirm returns `CONFIRM_REQUIRED` and deletes nothing (decoy user test).
  - Correct confirm returns `deleted: true`, `user_rows_remaining: 0`, and `audit_receipt.email_sha256` (no raw email).
  - Post-run: `SELECT COUNT(*) FROM users WHERE email = 'pmo-purge-proof@example.com'` → **0**.
  EVIDENCE: parent re-run `4 passed`. Proof and decoy emails count is 0. Wrong confirm leaves the decoy. HTTP execute stays disabled unless both env flags are set.