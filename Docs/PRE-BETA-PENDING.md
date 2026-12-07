# Pre-Beta Pending Ledger (Explicitly Deferred)

> **Scope Rule:** All core Autopilot product flows (`/` landing, 4-step Onboarding with real PDF/DOCX parsing, 5-tab workspace, Live Multi-Company ATS Jobs Portal across 14 Greenhouse/Lever/Ashby boards, Public URL Job Importer, Per-Job Dynamic CV Re-Stitching, Hybrid 1-Click Action Holds, Applied Transparency Drawer with real `.docx` export, Base CV & Role Loops Studio, Extension Companion, PostgreSQL 16 schema + RLS migrations `0000`–`0005`, and Python FastAPI engine) are **built and operational**.
>
> Only **Authentication** and **Subscription / Billing Enforcement** are intentionally held out of active runtime gates until the public Beta milestone, as requested.

---

## 1. Authentication & Multi-Tenant Account Identity (`PENDING BEFORE BETA`)

The server security middleware (`apps/web/src/middleware.ts` + `/api/v1/*`) and PostgreSQL Row-Level Security (`ja_app` + `current_app_user_id()`) are already in place. Before opening public multi-user Beta, wire the interactive user-facing auth layer:

- [ ] **Better Auth UI (`/login`, `/signup`, Modal on `/?sign_in=required`):** Render sign-in / sign-up forms using Better Auth (`better-auth` in `@ja/web`), including Google OAuth, Passkeys, and email/password flows.
- [ ] **Restore Route-Level Workspace Protection:** Re-add `/studio`, `/autopilot`, `/jobs`, `/applications`, `/profiles`, `/offers`, `/settings`, `/onboarding`, and legacy redirect routes into `APP_PATHS` inside `apps/web/src/lib/auth/request-guard.ts` once `/login` UI exists so unauthenticated users are cleanly prompted to sign in rather than sharing local browser storage.
- [ ] **Hydrate Full `AutopilotWorkspaceState` from Postgres per User:** Upgrade `/api/v1/autopilot/state` so authenticated users read/write `profiles`, `truth_nodes`, `profile_loops`, `applications`, and `user_preferences` across devices instead of local browser persistence alone.
- [ ] **Chrome Extension PKCE Pairing Flow:** Connect the end-to-end Better Auth login inside `/settings` -> extension pair code exchange (`/api/v1/auth/extension/token`) and configure production `EXTENSION_ED25519_PRIVATE_KEY_PEM` + `VITE_EXTENSION_ED25519_PUBLIC_KEY_B64`.
- [ ] **Production Email Tracking Alias Provisioning:** Deploy Cloudflare Email Routing + `services/email-worker` to issue real `<uid_token>@track.jobsautopilot.co` addresses and move applications into `Screening` / `Interview` automatically from recruiter replies.

---

## 2. Subscription Plans, Paywalls & Payment Webhooks (`PENDING BEFORE BETA`)

Stripe and Razorpay adapters + idempotent webhook handlers exist under `apps/web/src/lib/billing/` and `apps/web/src/app/api/v1/billing/`. Before accepting real Beta payments:

- [ ] **Production Stripe & Razorpay Keys:** Configure real `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and India Pack `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` environment secrets (never committed to git).
- [ ] **Enforce Entitlement Limits on Role Loops & Daily Cycles:** Enforce `aim_free` (1 active Role Loop, portal browse + manual inspect) vs. `pro_monthly` ($29/mo) / `pass_90d` (Sprint Pass, up to 5 active Role Loops & continuous cycles) inside `/api/v1/autopilot/loops` and `/api/v1/autopilot/run-cycle`.
- [ ] **Upgrade Paywall & Billing Portal Polish:** Connect Pricing CTAs on `/`, `/autopilot`, and `/settings` -> `/billing` checkout flows (`stripe-adapter.ts` / `razorpay-adapter.ts`), invoice receipts, and cancellation/refund self-service.
- [ ] **Org / Career-Coach Seat Redemption:** Enable B2B2C cohort seat codes (`orgs` / `org_seats`) and k-anonymous (`k >= 5`) cohort dashboards for university/bootcamp Beta partners.

---

## 3. Infrastructure Env Checklist for Cloud Beta Launch

1. Set production `DATABASE_URL` (`ja_app` role) & `DATABASE_MIGRATION_URL` against managed PostgreSQL 16+ (`pgvector`, `pg_trgm`, `pg_textsearch`) and apply `0000`–`0005`.
2. Deploy `services/engine` (FastAPI) and air-gapped `services/rendercv-sandbox` (Docker `--network=none`) alongside Hatchet workflows for continuous scheduled ATS board ingestion + background tailoring.
3. Configure Cloudflare R2 private bucket + 5-minute signed URLs for uploaded CV originals and compiled PDF/DOCX artifacts.
