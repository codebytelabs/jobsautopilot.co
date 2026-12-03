# Gates: Wave batch 1 integration

Scope: parent wires engine routers, db seed script, invariants, and cross-package typecheck after the six leaves land. Live Docker stays out until the daemon is up.

- [x] G1: Invariants and banned-deps still pass
  CHECK: node infra/scripts/check-banned-deps.mjs && node infra/scripts/check-invariants.mjs
  EXPECT: INVARIANTS: PASS
  EVIDENCE: BANNED_DEPS: 0 (scanned 15 dependency/container manifests) | INVARIANTS: PASS

- [x] G2: Engine health import still loads with new routers mounted
  CHECK: uv run pytest services/engine/tests/test_healthz.py services/engine/tests/test_auth.py services/engine/tests/test_parsers.py services/engine/tests/test_ai_layer.py services/engine/tests/test_ats_pollers.py services/engine/tests/test_sponsors.py -q
  EXPECT: passed
  EVIDENCE: -- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html | 89 passed, 1 warning in 1.41s

- [x] G3: Workspace typecheck for touched TS packages
  CHECK: pnpm --filter @ja/web --filter @ja/ai --filter @ja/country-packs --filter @ja/core --filter @ja/db typecheck
  EXPECT: typecheck: Done
  EVIDENCE: apps/web typecheck$ tsc --noEmit | apps/web typecheck: Done
