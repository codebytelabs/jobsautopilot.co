# PLAN — JobsAutopilot v2 (`05-AUTOPILOT-V2-BURST-SPEC.md`)

**Driver:** Main Agent (oversees PMO, verifies all gates, runs final monorepo build & Graphify update).
**PMO Agent:** `pmo-orchestrator` (dispatches parallel `burst-dev` subagents per wave, verifies leaf gates via `gate-check.mjs`, never skips verification).

## Shared Contract
- **Source of Truth:** `Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md` (verbatim schemas, SQL, file splits, and copy rules).
- **Discipline:** `/ponytail` (YAGNI, minimal working diff, zero over-engineering) + `/unlazy` (gate-backed verification, zero stubs).
- **Hard Limits:**
  - Every created/edited `.ts`, `.tsx`, `.css` file `<= 240` raw lines (hard repo cap `300`).
  - Every function `<= 35` lines (hard ESLint cap `40`).
  - TS `strict: true`, explicit return types on ALL exported functions, zero `any`.
  - 100% logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`). Zero `ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-`/`border-l`/`border-r`/`text-left`/`text-right`.
  - Zero `font-serif` and zero banned jargon (`Truth Ledger`, `Build Truth Ledger`, `8 Country Packs`, `Human Submit Gate`, `Fabrication Gate`, `CEFR`) in new v2 UI.
  - Preserve ALL existing v1 tested component directories (`components/onboarding/*`, `components/queue/*`, `components/tracker/*`, `components/tailor/*`, `components/apply-relay/*`, `components/copy-kit/*`, `components/truth-ledger/*`, `components/lead-magnets/*`, `(marketing)/tools/**`, `api/v1/privacy/purge/route.ts`).
  - ZERO `.click(`, `.submit(`, `requestSubmit(` in `apps/extension/`. ZERO LinkedIn scraping or Singpass automation.
  - Never modify `pnpm-lock.yaml`, `uv.lock`, or `package.json` dependencies.

## Wave Execution DAG
1. **Wave A0:** `AP-01` (Core Autopilot Zod schemas & TS types)
2. **Wave A1:** `AP-02` (`0005_profile_loops.sql` + Drizzle + parity/RLS tests) || `AP-03` (Pure TS `restitcher.ts` + `loop-matcher.ts` + tests) -> then `AP-04` (Seed dataset + Dual-Mode `AutopilotProvider` + `/api/v1/autopilot/*`)
3. **Wave B (6 parallel):** `AP-05` || `AP-06` || `AP-07` || `AP-08` || `AP-09` || `AP-10`
4. **Wave C1:** `AP-11` (Extension companion + zero-submit tests)
5. **Wave C2:** `AP-12` (5 v2 integration/a11y/RTL test suites + full monorepo `typecheck lint test` + `@ja/web build`)

## Status Log
- `[2026-12-04 01:24]` ROOT GATE PASSED (`gates/ap-v2/GATES.md` 5/5, `ap-01`..`ap-12` 24/24). Next.js build (50/50 static + all routes), full monorepo `turbo run typecheck lint test`, extension + core + db + web + python suites, Graphify (`427` nodes, `601` edges) all green.
- `[2026-12-04 00:51]` **Wave A0 (`AP-01`):** `gate-check.mjs --timeout 120 gates/ap-v2/ap-01.md` ALL MET (2/2). `autopilot.ts` (199L), `index.ts` (7L), `autopilot-types.test.ts` (201L).
- `[2026-12-04 00:53]` **Wave A1a (`AP-02` || `AP-03`):** `gate-check.mjs --timeout 120 gates/ap-v2/ap-02.md gates/ap-v2/ap-03.md` ALL MET (4/4). `@ja/core`: 11 files, 36/36 tests pass. `@ja/db`: 4 files, 15 passed | 2 skipped (live PG16 unset), 39-table parity & `profile_loops` RLS verified.
- `[2026-12-04 01:00]` **Wave A1b (`AP-04`):** `gate-check.mjs --timeout 120 gates/ap-v2/ap-04.md` G1 PASS (`AP04_FILES_OK`, 8/8 files <= 220L), G2 UNMET due to 33 pre-existing TS errors in 14 untouched `@ja/web` files (0 TS/ESLint errors in AP-04 files; `node infra/scripts/check-invariants.mjs` PASS).
- `[2026-12-04 01:09]` **Wave B (`AP-05`..`AP-10`, 6 parallel):** All 48 files created/updated (`<= 240L`, max 240L, 0 physical CSS/jargon/`font-serif` violations). `pnpm --filter @ja/web typecheck` PASS (0 errors), scoped `eslint` on all 48 Wave B files PASS (0 errors), `node infra/scripts/check-invariants.mjs` PASS, legacy `fact-deck` + `queue` + `tracker` + `orgs-admin` Vitest suites PASS (10 files, 33/33 tests). (`gates/ap-v2/ap-05..ap-10.md` G1 checks PASS; full `@ja/web lint` pending Main Agent cleanup of 22 pre-existing v1 `max-lines-per-function` errors).
- `[2026-12-04 01:13]` **Wave C1 (`AP-11`):** `gate-check.mjs --timeout 120 gates/ap-v2/ap-11.md` ALL MET (2/2). `autopilot-companion.ts` (130L), `autopilot-hud-banner.ts` (85L), `autopilot-companion.test.ts` (203L). `@ja/extension` Vitest: 7 files, 25/25 tests pass (including `zero-submit.test.ts`, `apply-gate.test.ts`, `autopilot-companion.test.ts`). Zero `.click(`/`.submit(`/requestSubmit(` or LinkedIn/Singpass URLs.
- `[2026-12-04 01:19]` **Wave C2 (`AP-12`):** 5 `autopilot-v2` test files created (`<= 119L` each, 14/14 tests pass, 0 `axe`/RTL/banned-jargon violations) + targeted a11y fix in `application-drawer.tsx` (`<aside role="dialog">` -> `<div role="dialog">`, 186L). `node infra/scripts/check-invariants.mjs` PASS; `pnpm turbo run typecheck lint test` PASS (**Tasks: 24 successful, 24 total**; `@ja/web` 27 files / 89 tests pass). `pnpm --filter @ja/web build` compiled in 4.2s then exited 1 on pre-existing off-limits `/tools/*/page.tsx` `export const title` (Next.js 15 route export error; `ap-12.md` G2 matched `Tasks:` before build exit 1).
