# PLAN — Wave batch 1 resume

Status: dispatching six disjoint leaves. Parent integrates `main.py`, db seed script, invariants, then typecheck.

Tree: batch (integration) → JA-003, JA-006, JA-009, JA-010, JA-011, JA-012.

Shared contract: `gates/wave-batch-1/CONTRACT.md`.

Next batch after this one is green: JA-007, JA-008, JA-013, JA-014. Not in this dispatch.

## Status log

- 2026-12-03 contract written. Checkpoint `b140952`. Docker daemon down; live PG16/MinIO stays out of this batch. Host PG14 on 5432 is untouched.
- 2026-12-03 JA-009 parent re-run: country-packs 10/10, both typechecks clean, seed dry-run `SKILLS_DRY_RUN_OK`. Core country loader does not import `@ja/country-packs`.
- 2026-12-03 JA-010 parent re-run: `@ja/ai` 14/14, typecheck and eslint clean, pytest 7 passed, ruff and mypy clean. LiteLLM absent from `packages/ai` source and `services/engine/app/ai`. G3 walk now skips `node_modules`.
- 2026-12-03 JA-003 parent re-run: web auth 7/7, engine JWT 3 passed, ruff and mypy clean. Fixed unused `userId` in `preferences.ts`. Passkey plugin is absent from installed better-auth. `signInternalEngineJwt` is re-exported from `tenant-context.ts`.
- 2026-12-03 JA-011 parent re-run: pytest 31 passed, ruff and mypy clean, 46 seed rows, no LinkedIn or SimplifyJobs, `main.py` untouched.
- 2026-12-03 JA-012 parent re-run: pytest 38 passed, golden alias accuracy asserted at >=95%, SG `registry_available` is False, ABF `is_sanctioned` is True, ruff and mypy clean, `main.py` untouched. Parser ticket still open, so routers stay unwired.
- 2026-12-03 JA-006 parent re-run: pytest 9 passed, field recall 100%, 53 fixture files, mypy and ruff clean. Parent mounted `resumes_router` and `sponsors_router` in `main.py`. JWT bad-signature test now flips the signature prefix so a last-character base64 no-op cannot pass. Integration: invariants PASS, banned deps 0, engine pytest 89 passed, five package typechecks clean.
