# PLAN: JobsAutopilot v6 CV Craft, Gold-Standard Templates & Studio Naming (`CV-01`..`CV-08`)

> **Authoritative Blueprint:** `Docs/MASTER_BLUEPRINT/09-CV-CRAFT-AND-STUDIO-V6-BURST-SPEC.md`
> **PMO Coordinator (`pmo-v6`):** Orchestrates waves `C0 -> C1 -> C2 -> C3` with strict disjoint file ownership, runs `gate-check.mjs`, enforces `<= 240` raw lines per file (`300` hard cap), `<= 40` lines per function, `100%` logical CSS (`0` physical directional classes), `0` `"3-Pane Studio"` UI strings, `0` fake `candidate@jobsautopilot.co` / `000-0000` / `"Tailored for"` leaks, and visual inspection of generated PNGs across all 5 templates before sign-off.

## Wave Schedule & Disjoint File Ownership

- **Wave C0 (2 Parallel):**
  - `CV-01`: `apps/web/src/components/shell/{app-sidebar.tsx,command-palette.tsx}`, `apps/web/src/components/workspace-studio/three-pane-studio.tsx`, `apps/web/src/app/(app)/career/page.tsx`, `apps/web/src/components/marketing/{marketing-navbar.tsx,marketing-footer.tsx,hero-cv-upload.ts,bento-capabilities.tsx}`, `apps/web/src/components/onboarding-v2/processing-telemetry.tsx`, `apps/web/__tests__/{brand-uiux-v4/navigation-theme.test.tsx,global-studio-v3/three-pane-studio.test.tsx}`
  - `CV-02`: `packages/core/src/types/{autopilot.ts,studio-v3.ts}`, `packages/core/src/tailoring/{restitcher.ts,skill-categorizer.ts,cv-document.ts,index.ts}`, `apps/web/src/lib/autopilot/seed-profile.ts`, `apps/web/src/lib/cv/build-docx-payload.ts`, `packages/core/__tests__/cv-document.test.ts`
- **Wave C1 (4 Parallel):**
  - `CV-03`: `packages/core/src/tailoring/rendercv-yaml.ts`, `services/rendercv-sandbox/app/{compiler.py,server.py}`, `packages/core/src/server/rendercv-client.ts`, `packages/core/__tests__/rendercv-yaml.test.ts`
  - `CV-04`: `packages/core/src/server/{pdf.ts,pdf-themes.ts,pdf-layout.ts}`, `packages/core/__tests__/pdf-generator.test.ts`, `apps/web/src/app/api/public/export-pdf/route.ts`
  - `CV-05`: `packages/core/src/docx/{generator.ts,styles.ts,theme-profiles.ts}`, `packages/country-packs/templates/docx/*.json`, `apps/web/src/app/api/public/export-docx/route.ts`, `packages/core/__tests__/docx-generator.test.ts`
  - `CV-06`: `packages/core/src/tailoring/{cv-compiler.ts,latex-compiler.ts,print-html-compiler.ts}`, `packages/core/__tests__/cv-compiler.test.ts`
- **Wave C2 (1 Worker):**
  - `CV-07`: `apps/web/src/components/cv-studio/{paper-cv-sheet.tsx,paper-sheet-styles.ts,cv-export-toolbar.tsx,answer-vault-panel.tsx,live-cv-studio-pane.tsx}`
- **Wave C3 (Release Gate & Visual Audit):**
  - `CV-08`: `infra/scripts/audit-cv-exports.mjs`, `apps/web/__tests__/cv-craft-v6/cv-exports-v6.test.ts`, `CLAUDE.md`, `gates/cv-v6/*.md` + full build, PNG visual inspection, `graphify update .`, and release verification.
