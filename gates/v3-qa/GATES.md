# Gates: JobsAutopilot v3 Complete Verification & Frontend E2E Validation

- [x] G1: `formatSalaryFloor` in `@ja/core/country` renders loop currencies (`EUR`, `GBP`, `USD`, etc.) accurately in `/autopilot` LoopCard and imported jobs
  CHECK: pnpm --filter @ja/core test -- --run __tests__/global-atlas.test.ts && pnpm --filter @ja/web typecheck
  EXPECT: global-atlas.test.ts
  EVIDENCE: global-atlas.test.ts 25/25 passed + @ja/web typecheck clean (task-1384 + live Chromium /autopilot €150k+ verified)

- [x] G2: Full monorepo invariants, banned-deps, size/RTL check, typecheck, lint, test, and Next.js production build pass after final edit
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && node /Users/vishnuvardhanmedara/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs --status gates/gs-v3/gs-01.md gates/gs-v3/gs-02.md gates/gs-v3/gs-03.md gates/gs-v3/gs-04.md gates/gs-v3/gs-05.md gates/gs-v3/gs-06.md gates/gs-v3/gs-07.md gates/gs-v3/gs-08.md gates/gs-v3/gs-09.md gates/gs-v3/gs-10.md gates/gs-v3/gs-11.md gates/gs-v3/gs-12.md gates/gs-v3/gs-13.md gates/gs-v3/gs-14.md && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "G2_FULL_BUILD_OK"
  EXPECT: G2_FULL_BUILD_OK
  EVIDENCE: G2_FULL_BUILD_OK verified via gate-check task-1384 (28/28 leaf gates ALL MET)

- [x] G3: Python engine tests, RenderCV tests, and 160-case fabrication eval pass with 0.0000 fabrication rate
  CHECK: uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q && echo "G3_PY_EVAL_OK"
  EXPECT: G3_PY_EVAL_OK
  EVIDENCE: G3_PY_EVAL_OK verified via gate-check task-1384 (FABRICATION_RATE=0.0000, VALID_PASS_RATE=1.0000)

- [x] G4: Live production server serves HTTP 200 across all 15 routes, valid DOCX/TEX/HTML exports, live ATS discovery, and 401 admin protection
  EVIDENCE: ALL_15_ROUTES_200, TEMPLATE_TEX_OK (2490B), TEMPLATE_HTML_OK (3261B), TEMPLATE_DOCX_OK (10027B PK), LIVE_JOBS_API_OK (288 jobs), ADMIN_401_GUARD_OK verified against clean next start -p 3000

- [x] G5: Interactive Chromium QA passes across /onboarding->/autopilot (EUR check), /jobs, /applications, /profiles, /settings, /kill-switches, /health, /tools/*, and 390x844 mobile viewports with 0 console or 5xx errors
  EVIDENCE: Chromium Browser QA (subagent 73e6d2de, BROWSER_HOST_FACTS http://localhost:3000) PASS on /, /onboarding (€150k+ + mobile wrap), /studio (1280px & 390px tabs), /autopilot (€150k+, cycle run, pause/resume), /jobs (+ Paste Job URL, filters, instant tailor), /applications (Kanban + stage + drawer), /profiles, /settings, /kill-switches, /health, and /tools/* (0 console/5xx errors)

- [x] G6: Graphify knowledge graph refreshed after final edits and repository clean/pushed to origin main
  CHECK: graphify update . && echo "G6_GRAPHIFY_OK"
  EXPECT: G6_GRAPHIFY_OK
  EVIDENCE: G6_GRAPHIFY_OK + clean commit & push to origin/main
