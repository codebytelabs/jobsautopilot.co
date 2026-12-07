# PLAN: JobsAutopilot v4 Brand, Logo (Direction A) & UI/UX Overhaul (`BU-01`..`BU-10`)

> **Authoritative Blueprint:** `Docs/MASTER_BLUEPRINT/07-BRAND-UIUX-V4-BURST-SPEC.md`  
> **Selected Brand Mark:** **Direction A — `Flight Director Delta`** (`flight_delta`)  
> **PMO Coordinator (`pmo-v4`):** Runs strictly in DAG wave order, isolates every `burst-dev-v4` agent to disjoint `Owned Files`, verifies every leaf gate with `gate-check.mjs`, re-checks integration invariants, and refuses done until `gates/bu-v4/GATES.md` shows `ALL MET`.

## Wave Schedule & Disjoint Ownership

- **Wave A0 (Parallel):**
  - `BU-01`: `packages/ui/src/styles/tokens.css`, `packages/ui/src/tokens/*`, `packages/ui/src/index.ts`, `packages/ui/package.json`, `apps/web/src/app/globals.css`
  - `BU-02`: `packages/ui/src/brand/*`, `apps/web/src/app/{icon.svg,apple-icon.tsx,opengraph-image.tsx,manifest.ts}`
  *(Note: `BU-02` only creates new files in `packages/ui/src/brand/*`; `BU-01` exports `./brand` after `BU-02` finishes or `BU-03`/`BU-04` import cleanly via `packages/ui/src/index.ts`.)*
- **Wave A1 (Sequential A1a -> A1b, depends on A0):**
  - `BU-03` (`A1a`): `packages/ui/src/index.ts` (`brand` export if needed), `apps/web/src/lib/theme/theme-density-script.ts`, `apps/web/src/components/shell/{theme-toggle.tsx,density-toggle.tsx,command-palette.tsx}`, `apps/web/src/app/layout.tsx`
  - `BU-04` (`A1b`): `apps/web/src/components/shell/{app-sidebar.tsx,app-topbar.tsx}`, `apps/web/src/components/marketing/{marketing-navbar.tsx,marketing-footer.tsx,tools-subnav.tsx}`, `apps/web/src/app/(marketing)/{layout.tsx,page.tsx,tools/layout.tsx}`, `apps/web/src/app/(admin)/layout.tsx`, `apps/web/src/app/(org)/org/[slug]/layout.tsx`
- **Wave B + C1 (5 Parallel Agents, depend on A1 / A0):**
  - `BU-05`: `apps/web/src/components/marketing/{hero-autopilot.tsx,hero-cv-upload.ts,hero-paper-morph.tsx,cv-standards-explorer.tsx,bento-capabilities.tsx,pricing-section.tsx,live-pipeline-demo.tsx}`
  - `BU-06`: `apps/web/src/components/workspace-studio/*`, `apps/web/src/components/cv-studio/*`
  - `BU-07`: `apps/web/src/components/{autopilot,jobs-portal,applied,profiles,onboarding-v2,global-inputs}/*`
  - `BU-08`: `apps/web/src/components/lead-magnets/*`, `apps/web/src/app/(marketing)/tools/**/page.tsx`, `apps/web/src/app/(app)/{offers,career}/page.tsx`, `apps/web/src/components/career/offer-calculator.tsx`
  - `BU-09`: `apps/extension/{public/icon-*.png,wxt.config.ts,ui/hud.css,ui/shadow-hud.tsx,entrypoints/sidepanel/main.tsx}`
- **Wave C2 (Depends on B + C1):**
  - `BU-10`: `packages/ui/__tests__/brand-contrast.test.ts`, `apps/web/__tests__/brand-uiux-v4/navigation-theme.test.tsx`, `CLAUDE.md`, full monorepo build, Python eval & root `gates/bu-v4/GATES.md`.
