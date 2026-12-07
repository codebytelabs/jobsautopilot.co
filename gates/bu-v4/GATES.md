# Gates: JobsAutopilot v4 Brand, Logo (Direction A) & UI/UX Overhaul (`BU-01`..`BU-10`)

- [x] V4-1: All 10 leaf gates (`bu-01.md`..`bu-10.md`) pass `gate-check.mjs`
  CHECK: node /Users/vishnuvardhanmedara/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs --status gates/bu-v4/bu-01.md gates/bu-v4/bu-02.md gates/bu-v4/bu-03.md gates/bu-v4/bu-04.md gates/bu-v4/bu-05.md gates/bu-v4/bu-06.md gates/bu-v4/bu-07.md gates/bu-v4/bu-08.md gates/bu-v4/bu-09.md gates/bu-v4/bu-10.md
  EXPECT: ALL MET (20 met)
  EVIDENCE: gates/bu-v4/bu-10.md: 2 gates | ALL MET (20 met)

- [x] V4-2: All new & edited v4 files stay <=240 raw lines and use zero physical directional CSS classes
  CHECK: node -e "const fs=require('fs'),path=require('path');const targets=['packages/ui/src/brand','packages/ui/src/tokens','packages/ui/src/styles/tokens.css','apps/web/src/app/globals.css','apps/web/src/lib/theme','apps/web/src/components/shell','apps/web/src/components/marketing','apps/web/src/components/workspace-studio','apps/web/src/components/cv-studio','apps/web/src/components/lead-magnets','apps/extension/ui/hud.css','apps/extension/ui/shadow-hud.tsx','apps/extension/entrypoints/sidepanel/main.tsx'];const walk=(p)=>fs.existsSync(p)?(fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(f=>walk(path.join(p,f))):[p]):[];const files=targets.flatMap(walk).filter(f=>/\.(ts|tsx|css)$/.test(f));const bad=[];const phys=/(?:^|[\s\"'\`])(ml|mr|pl|pr|left|right|border-l|border-r|text-left|text-right)-/;for(const f of files){const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);if(lines.length>240)bad.push(f+':lines='+lines.length);lines.forEach((l,i)=>{if(phys.test(l))bad.push(f+':'+(i+1)+':physical')});}console.log(bad.length?'FAIL:'+bad.join(';'):'V4_STYLE_AND_SIZE_OK files='+files.length);"
  EXPECT: V4_STYLE_AND_SIZE_OK
  EVIDENCE: V4_STYLE_AND_SIZE_OK files=44

- [x] V4-3: Repo invariants, banned-deps, and zero inverted `bg-cobalt text-surface` CTAs across components
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && (rg -n "bg-cobalt\b[^\"']*text-surface|text-surface[^\"']*bg-cobalt\b" apps/web/src/components packages/ui/src && exit 1 || echo "V4_CONTRAST_AND_INVARIANTS_OK")
  EXPECT: V4_CONTRAST_AND_INVARIANTS_OK
  EVIDENCE: BANNED_DEPS: 0 (scanned 16 dependency/container manifests) | V4_CONTRAST_AND_INVARIANTS_OK

- [x] V4-4: Python engine, RenderCV, and 160-case fabrication eval remain 100% green (`0.0000` leak)
  CHECK: uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q && echo "V4_PY_EVAL_OK"
  EXPECT: V4_PY_EVAL_OK
  EVIDENCE: The event loop scope for asynchronous fixtures will default to the fixture scope. Future versions of pytest-asyncio will default the loop scope for asynchronous fixtures to "function" scope. Set the d

- [x] V4-5: Full 8-package monorepo typecheck, lint, test, and Next.js production build pass
  CHECK: pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "V4_BUILD_OK"
  EXPECT: V4_BUILD_OK
  EVIDENCE: ⚠ metadataBase property in metadata export is not set for resolving social open graph or twitter images, using "http://localhost:3000". See https://nextjs.org/docs/app/api-reference/functions/generate
