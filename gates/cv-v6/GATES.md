# Gates: JobsAutopilot v6 CV Craft & Studio Release (`CV-01`..`CV-08`)

- [x] CV6-1: Zero `"3-Pane Studio"` UI strings in `apps/web/src` and all `cv-01.md`..`cv-08.md` gates met
  CHECK: (! rg -n "3-Pane Studio" apps/web/src) && node /Users/vishnuvardhanmedara/.agents/skills/unlazy/scripts/gate-check.mjs --status gates/cv-v6/cv-01.md gates/cv-v6/cv-02.md gates/cv-v6/cv-03.md gates/cv-v6/cv-04.md gates/cv-v6/cv-05.md gates/cv-v6/cv-06.md gates/cv-v6/cv-07.md gates/cv-v6/cv-08.md
  EXPECT: ALL MET
  EVIDENCE: CV6_NO_3PANE_OK | ALL MET (16 met across cv-01.md..cv-08.md)

- [x] CV6-2: Export audit passes across all 5 themes and 8 archetypes (zero fake contact, zero `Tailored for` leak, exact Letter/A4, Experience before Education, distinct PDFs)
  CHECK: pnpm --filter @ja/web exec tsx ../../infra/scripts/audit-cv-exports.mjs
  EXPECT: CV_EXPORT_AUDIT_OK
  EVIDENCE: CV_EXPORT_AUDIT_OK combinations=40 distinct_pdf_themes=5

- [x] CV6-3: All v6 new and edited files stay <= 240 raw lines and use zero physical directional CSS classes
  CHECK: node -e "const fs=require('fs'),path=require('path');const targets=['packages/core/src/server','packages/core/src/docx','packages/core/src/tailoring','apps/web/src/components/cv-studio','apps/web/src/lib/cv'];const walk=(p)=>fs.existsSync(p)?(fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(f=>walk(path.join(p,f))):[p]):[];const files=targets.flatMap(walk).filter(f=>/\.(ts|tsx|css)$/.test(f));const bad=[];const phys=/(?:^|[\s\"'\`])(ml|mr|pl|pr|left|right|border-l|border-r|text-left|text-right)-/;for(const f of files){const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);if(lines.length>240)bad.push(f+':lines='+lines.length);lines.forEach((l,i)=>{if(phys.test(l))bad.push(f+':'+(i+1)+':physical')});}console.log(bad.length?'FAIL:'+bad.join(';'):'V6_STYLE_AND_SIZE_OK files='+files.length);"
  EXPECT: V6_STYLE_AND_SIZE_OK
  EVIDENCE: V6_STYLE_AND_SIZE_OK files=37

- [x] CV6-4: Repo invariants, banned deps, Python engine, 160-case fabrication eval, and RenderCV tests pass
  CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && .venv/bin/pytest services/engine/tests -q && .venv/bin/python services/engine/app/tailoring/eval_cli.py && .venv/bin/pytest services/rendercv-sandbox/tests -q
  EXPECT: FABRICATION_RATE=0.0000
  EVIDENCE: INVARIANTS: PASS | BANNED_DEPS: 0 (16 manifests) | 135 passed | TOTAL=160 ADVERSARIAL=120 VALID=40 FABRICATION_RATE=0.0000 VALID_PASS_RATE=1.0000 | 5 passed

- [x] CV6-5: Full 8-package Turbo typecheck/lint/test and Next.js production build succeed cleanly
  CHECK: pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "V6_BUILD_OK"
  EXPECT: V6_BUILD_OK
  EVIDENCE: Tasks: 24 successful, 24 total & next build 56 static pages (exit 0) | graphify AST 808/808 files
