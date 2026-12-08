# Gates: JobsAutopilot v5 Market-Ready Launch (`MR-01`..`MR-12`)

- [x] V5-1: All 12 leaf gates (`mr-01.md`..`mr-12.md`) pass `gate-check.mjs`
  CHECK: node /Users/vishnuvardhanmedara/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs --status gates/mr-v5/mr-01.md gates/mr-v5/mr-02.md gates/mr-v5/mr-03.md gates/mr-v5/mr-04.md gates/mr-v5/mr-05.md gates/mr-v5/mr-06.md gates/mr-v5/mr-07.md gates/mr-v5/mr-08.md gates/mr-v5/mr-09.md gates/mr-v5/mr-10.md gates/mr-v5/mr-11.md gates/mr-v5/mr-12.md
  EXPECT: ALL MET (24 met)
  EVIDENCE: gates/mr-v5/mr-12.md: 2 gates | ALL MET (24 met)

- [x] V5-2: All new & edited v5 files stay <=240 raw lines and use zero physical directional CSS classes
  CHECK: node -e "const fs=require('fs'),path=require('path');const targets=['packages/core/src/tailoring/llm-restitcher.ts','packages/core/src/tailoring/interview-prep.ts','packages/core/src/server/pdf.ts','apps/web/src/lib/jobs','apps/web/src/components/cv-studio','apps/web/src/components/workspace-studio','apps/web/src/components/applied/guided-apply-drawer.tsx','apps/web/src/components/career/interview-prep-studio.tsx','apps/web/src/components/career/referral-outreach-studio.tsx','apps/web/src/components/billing','apps/web/src/components/shell/extension-status-pill.tsx','apps/extension/lib/packet-bridge.ts'];const walk=(p)=>fs.existsSync(p)?(fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(f=>walk(path.join(p,f))):[p]):[];const files=targets.flatMap(walk).filter(f=>/\.(ts|tsx|css)$/.test(f));const bad=[];const phys=/(?:^|[\s\"'\`])(ml|mr|pl|pr|left|right|border-l|border-r|text-left|text-right)-/;for(const f of files){const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);if(lines.length>240)bad.push(f+':lines='+lines.length);lines.forEach((l,i)=>{if(phys.test(l))bad.push(f+':'+(i+1)+':physical')});}console.log(bad.length?'FAIL:'+bad.join(';'):'V5_STYLE_AND_SIZE_OK files='+files.length);"
  EXPECT: V5_STYLE_AND_SIZE_OK
  EVIDENCE: V5_STYLE_AND_SIZE_OK files=36

- [x] V5-3: Repo invariants, banned-deps, and zero inverted `bg-cobalt text-surface` CTAs across components
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && (rg -n "bg-cobalt\b[^\"']*text-surface|text-surface[^\"']*bg-cobalt\b" apps/web/src/components packages/ui/src && exit 1 || echo "V5_CONTRAST_AND_INVARIANTS_OK")
  EXPECT: V5_CONTRAST_AND_INVARIANTS_OK
  EVIDENCE: BANNED_DEPS: 0 (scanned 16 dependency/container manifests) | V5_CONTRAST_AND_INVARIANTS_OK

- [x] V5-4: Python engine, RenderCV, and 160-case fabrication eval pass with `0.0000` leak rate
  CHECK: uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q && echo "V5_PY_EVAL_OK"
  EXPECT: V5_PY_EVAL_OK
  EVIDENCE: 135 passed | TOTAL=160 ADVERSARIAL=120 VALID=40 FABRICATION_RATE=0.0000 VALID_PASS_RATE=1.0000 | 5 passed | V5_PY_EVAL_OK

- [x] V5-5: Full 8-package monorepo typecheck, lint, test, and Next.js production build succeed
  CHECK: pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "V5_BUILD_OK"
  EXPECT: V5_BUILD_OK
  EVIDENCE: 24 successful (8 packages: core 87, ui 17, web 131, extension 26, db 15, ai 14, country-packs 10, email-worker 2) & next build 56 static pages | V5_BUILD_OK
