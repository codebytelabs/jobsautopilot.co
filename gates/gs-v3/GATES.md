# Gates: JobsAutopilot v3 Global Career Studio (`06-GLOBAL-STUDIO-V3-BURST-SPEC.md`)

Scope: Full delivery of `GS-01`..`GS-14` closing all 5 external audit P0s, shipping borderless 249-country + 32-currency support, downloadable multi-standard CVs (`DOCX/TEX/HTML-PDF/MD`), and the Spatial 3-Pane Career Studio (`/studio`), with zero regressions.

- [x] R1: All 14 leaf gate files (`gates/gs-v3/gs-01.md`..`gs-14.md`) pass `gate-check.mjs`
  CHECK: node /Users/vishnuvardhanmedara/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs --status gates/gs-v3/gs-01.md gates/gs-v3/gs-02.md gates/gs-v3/gs-03.md gates/gs-v3/gs-04.md gates/gs-v3/gs-05.md gates/gs-v3/gs-06.md gates/gs-v3/gs-07.md gates/gs-v3/gs-08.md gates/gs-v3/gs-09.md gates/gs-v3/gs-10.md gates/gs-v3/gs-11.md gates/gs-v3/gs-12.md gates/gs-v3/gs-13.md gates/gs-v3/gs-14.md
  EXPECT: ALL MET (28 met)
  EVIDENCE: ALL MET (28 met) verified after final UI/CSP edit via task-1277

- [x] R2: All new v3 source files stay <=240 raw lines and use zero physical CSS direction classes
  CHECK: node -e "const fs=require('fs'),path=require('path');const dirs=['packages/core/src/country/global-atlas.ts','packages/core/src/country/archetype-resolver.ts','packages/core/src/types/studio-v3.ts','packages/core/src/tailoring/fact-verifier.ts','packages/core/src/tailoring/role-expander.ts','packages/core/src/tailoring/outreach-drafter.ts','packages/core/src/tailoring/cv-compiler.ts','packages/core/src/tailoring/ats-verifier.ts','apps/web/src/components/global-inputs','apps/web/src/components/workspace-studio','apps/web/src/components/cv-studio','apps/extension/lib/packet-bridge.ts'];const walk=(p)=>fs.existsSync(p)?(fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(f=>walk(path.join(p,f))):[p]):[];const files=dirs.flatMap(walk).filter(f=>/\.(ts|tsx|css)$/.test(f));const bad=[];const phys=/(?:^|[\s\"'\`])(ml|mr|pl|pr|left|right|border-l|border-r|text-left|text-right)-/;for(const f of files){const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);if(lines.length>240)bad.push(f+':lines='+lines.length);lines.forEach((l,i)=>{if(phys.test(l))bad.push(f+':'+(i+1)+':physical')});}console.log(bad.length?'FAIL:'+bad.join(';'):'V3_STYLE_AND_SIZE_OK files='+files.length);"
  EXPECT: V3_STYLE_AND_SIZE_OK
  EVIDENCE: V3_STYLE_AND_SIZE_OK verified via task-1277

- [x] R3: Repo invariants and banned dependencies checks pass
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs
  EXPECT: INVARIANTS: PASS
  EVIDENCE: INVARIANTS: PASS and 0 banned dependencies verified via task-1277

- [x] R4: 160-case fabrication eval and Python suites pass with 0.0% fabrication leaks
  CHECK: uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q && echo "PY_EVAL_OK"
  EXPECT: PY_EVAL_OK
  EVIDENCE: PY_EVAL_OK verified via task-1277

- [x] R5: Full monorepo typecheck, lint, test, and Next.js production build succeed
  CHECK: pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "V3_BUILD_OK"
  EXPECT: V3_BUILD_OK
  EVIDENCE: V3_BUILD_OK + live Chromium QA PASS on /, /onboarding, /studio verified after CSP & 1280px layout fixes (task-1277)
