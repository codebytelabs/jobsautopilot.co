# Gates: JobsAutopilot v2 Root Delivery (`05-AUTOPILOT-V2-BURST-SPEC.md`)

Scope: Full delivery of `AP-01`..`AP-12` with zero regressions to existing 50 Vitest + 116 pytest tests, strict invariants, logical CSS, line/fn limits, A11y/RTL tests, and production `@ja/web build`.

- [x] V1: All 12 leaf gate files (`gates/ap-v2/ap-01.md`..`ap-12.md`) pass `gate-check.mjs`
  CHECK: node /Users/vishnuvardhanmedara/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs --status gates/ap-v2/ap-01.md gates/ap-v2/ap-02.md gates/ap-v2/ap-03.md gates/ap-v2/ap-04.md gates/ap-v2/ap-05.md gates/ap-v2/ap-06.md gates/ap-v2/ap-07.md gates/ap-v2/ap-08.md gates/ap-v2/ap-09.md gates/ap-v2/ap-10.md gates/ap-v2/ap-11.md gates/ap-v2/ap-12.md
  EXPECT: ALL MET (24 met)
  EVIDENCE: gates/ap-v2/ap-12.md: 2 gates | ALL MET (24 met)

- [x] V2: All new v2 files obey <=240 raw lines cap and zero physical Tailwind direction classes
  CHECK: node -e "const fs=require('fs'),path=require('path');const dirs=['packages/core/src/types/autopilot.ts','packages/core/src/tailoring/restitcher.ts','packages/core/src/scoring/loop-matcher.ts','apps/web/src/lib/autopilot','apps/web/src/components/marketing','apps/web/src/components/shell','apps/web/src/components/onboarding-v2','apps/web/src/components/autopilot','apps/web/src/components/jobs-portal','apps/web/src/components/applied','apps/web/src/components/profiles','apps/web/src/components/settings','apps/extension/lib/autopilot-companion.ts','apps/extension/ui/autopilot-hud-banner.ts'];const walk=(p)=>fs.existsSync(p)?(fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(f=>walk(path.join(p,f))):[p]):[];const files=dirs.flatMap(walk).filter(f=>/\.(ts|tsx|css)$/.test(f));const bad=[];const phys=/\b(ml|mr|pl|pr|left|right|border-l|border-r|text-left|text-right)-/;for(const f of files){const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);if(lines.length>240)bad.push(f+':lines='+lines.length);lines.forEach((l,i)=>{if(phys.test(l))bad.push(f+':'+(i+1)+':physical')});}console.log(bad.length?'FAIL:'+bad.join(';'):'V2_STYLE_AND_SIZE_OK files='+files.length);"
  EXPECT: V2_STYLE_AND_SIZE_OK
  EVIDENCE: V2_STYLE_AND_SIZE_OK files=45

- [x] V3: Repo invariants and banned dependencies check pass
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs
  EXPECT: INVARIANTS: PASS
  EVIDENCE: INVARIANTS: PASS | BANNED_DEPS: 0 (scanned 16 dependency/container manifests)

- [x] V4: Full monorepo typecheck, lint, test, and Next.js production build succeed
  CHECK: pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "BUILD_OK"
  EXPECT: BUILD_OK
  EVIDENCE: BUILD_OK | ⚠ The Next.js plugin was not detected in your ESLint configuration. See https://nextjs.org/docs/app/api-reference/config/eslint#migrating-existing-config

- [x] V5: Python engine + sandbox tests remain green
  CHECK: uv run pytest services/engine/tests -q && uv run pytest services/rendercv-sandbox/tests -q && echo "PYTEST_OK"
  EXPECT: PYTEST_OK
  EVIDENCE: The event loop scope for asynchronous fixtures will default to the fixture scope. Future versions of pytest-asyncio will default the loop scope for asynchronous fixtures to "function" scope. Set the d
