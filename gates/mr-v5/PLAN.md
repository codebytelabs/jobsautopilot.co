# PLAN: JobsAutopilot v5 Market-Ready Launch (`MR-01`..`MR-12`)

> **Authoritative Blueprint:** `Docs/MASTER_BLUEPRINT/08-MARKET-READY-V5-BURST-SPEC.md`  
> **PMO Coordinator (`pmo-v5`):** Runs strictly wave-by-wave (`M0 -> M1 -> M2 -> M3`), assigns disjoint `Owned Files` per `burst-dev-v5` worker, verifies every leaf gate via `gate-check.mjs`, enforces `<=240` lines/file (`300` hard cap), `<=40` lines/function, `0.0000` fabrication leak rate, `0` `.click()/.submit()` in extension, `100%` logical CSS, and `bg-cobalt-btn text-ink-on-cobalt`, and refuses done until `gates/mr-v5/GATES.md` shows `ALL MET (5 met)`.

## Wave Schedule & Disjoint Ownership

- **Wave M0 (3 Parallel — Core Intelligence, True PDF & Global Supply):**
  - `MR-01`: `packages/core/src/tailoring/llm-restitcher.ts`, `packages/core/src/tailoring/index.ts`, `packages/core/__tests__/llm-restitcher.test.ts`, `apps/web/src/app/api/public/tailor/route.ts`
  - `MR-02`: `packages/core/package.json`, `packages/core/src/server/pdf.ts`, `packages/core/__tests__/pdf-generator.test.ts`, `apps/web/src/app/api/public/export-pdf/route.ts`
  - `MR-03`: `apps/web/src/lib/jobs/{live-boards-catalog.ts,live-aggregators.ts,live-ats.ts,live-types.ts}`, `apps/web/src/app/api/public/jobs/live/route.ts`, `apps/web/__tests__/market-ready-v5/global-job-supply.test.ts`
- **Wave M1 (3 Parallel — Interactive Studio, X-Ray & Honest HITL):**
  - `MR-04`: `apps/web/src/components/cv-studio/{paper-cv-sheet.tsx,inline-diff-panel.tsx,live-cv-studio-pane.tsx,cv-export-toolbar.tsx,studio-derived.ts}`
  - `MR-05`: `apps/web/src/components/cv-studio/ats-xray-modal.tsx`, `apps/web/src/components/workspace-studio/{sample-profile-banner.tsx,quick-url-tailor.tsx,three-pane-studio.tsx,suitability-feed-pane.tsx}`, `apps/web/src/components/jobs-portal/portal-filter-bar.tsx`
  - `MR-06`: `apps/extension/lib/packet-bridge.ts`, `apps/web/src/components/shell/{extension-status-pill.tsx,app-topbar.tsx}`, `apps/web/src/components/applied/guided-apply-drawer.tsx`, `apps/web/src/components/marketing/{hero-cv-upload.ts,bento-capabilities.tsx}`
- **Wave M2 (3 Parallel — Retention, Referrals & 4-Tier Sprint/PPP Pricing):**
  - `MR-07`: `packages/core/src/tailoring/{interview-prep.ts,index.ts}`, `packages/core/__tests__/interview-prep.test.ts`, `apps/web/src/components/career/interview-prep-studio.tsx`, `apps/web/src/app/(app)/tracker/[appId]/prep/page.tsx`, `apps/web/src/components/applied/application-drawer.tsx`
  - `MR-08`: `apps/web/src/components/career/referral-outreach-studio.tsx`, `apps/web/src/app/(app)/referrals/page.tsx`, `apps/web/src/components/shell/app-sidebar.tsx`
  - `MR-09`: `apps/web/src/components/marketing/pricing-section.tsx`, `apps/web/src/app/(app)/billing/page.tsx`, `apps/web/src/components/billing/billing-shell.tsx`
- **Wave M3 (Launch Track & Final Release Verification):**
  - `MR-10` & `MR-11` (Parallel, before `MR-12`):
    - `MR-10`: `apps/web/src/app/(auth)/{login,signup}/page.tsx`, `apps/web/src/lib/autopilot/{cloud-sync.ts,autopilot-provider.tsx}`, `apps/web/src/app/api/v1/autopilot/state/route.ts`
    - `MR-11`: `apps/web/src/lib/billing/{plans.ts,plan-catalog.ts}`, `apps/web/src/components/billing/quota-banner.tsx`, `apps/web/src/app/api/v1/billing/checkout/route.ts`, `apps/web/__tests__/billing/plan-catalog.test.ts`
  - `MR-12`: `apps/web/__tests__/market-ready-v5/market-ready-e2e.test.tsx`, `CLAUDE.md`, `Docs/PRE-BETA-PENDING.md`, `gates/mr-v5/GATES.md` + full build/eval verification.
