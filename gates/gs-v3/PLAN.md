# PLAN: JobsAutopilot v3 Global Career Studio (`GS-01`..`GS-14`)

> Authoritative blueprint: `Docs/MASTER_BLUEPRINT/06-GLOBAL-STUDIO-V3-BURST-SPEC.md` (`CLAUDE.md` #1).
> PMO Orchestrator executes waves strictly in DAG order, keeps every `burst-dev` agent inside disjoint `Owned Files`, verifies every leaf gate with `gate-check.mjs`, and refuses completion until root `gates/gs-v3/GATES.md` shows `ALL MET`.

## Wave Schedule

- **Wave A0 (`GS-01`)**: Core v3 schemas, 249-country Global Atlas, 32 currencies, 8-archetype resolver.
- **Wave A1 (`GS-02`, `GS-04` parallel)**: Audit P0-2/P0-3 Bulletproof Fact-Lock Verifier + 160-case eval; Audit P0-5 Server-verified admin session guard + live kill-switch runtime store.
- **Wave A2a (`GS-03`)**: Audit P0-4 Scope-safe restitcher, Open-Ended Intent parser, Adjacent Role Expander, Cover/DM drafter & Skill Bridge detector.
- **Wave A2b (`GS-05`, `GS-06`, `GS-07` parallel)**: Multi-standard CV compiler (`PDF/DOCX/TEX/MD` + ATS parse verifier); Honest lifecycle + Answer Vault + 24-board live ATS discovery; Global location/currency/open-intent UI primitives.
- **Wave B (`GS-08`, `GS-09`, `GS-10`, `GS-11`, `GS-12` parallel)**: Split Hero + Paper Morph + Regional Templates (`/`), Conversational Onboarding + Streaming Telemetry (`/onboarding`), Spatial 3-Pane Studio Panes 1–2, Pane 3 Paper CV/Cover/Vault Studio, Global Shell + Follow-Up CRM.
- **Wave C1 (`GS-13`)**: `/studio` 3-pane assembly + Chrome Companion `JA_STAGE_APPLICATION_PACKET` quick-fill bridge.
- **Wave C2 (`GS-14`)**: Full v3 behavioral, fabrication eval, global reach, a11y/RTL & production build gate.

## Status Log

- **2026-12-07 (`COMPLETE`)**: `GS-01`..`GS-14` (`28/28` leaf checks) and root `GATES.md` (`5/5` `R1`..`R5`) `ALL MET`. Fixed production CSP (`apps/web/src/lib/auth/request-guard.ts`) and 1280px 3-pane Studio layout (`three-pane-studio.tsx`), verified cleanly with interactive Chromium QA across `/`, `/onboarding`, and `/studio` (`0` console/network errors). Auth UI & paid Subscriptions remain deferred in `Docs/PRE-BETA-PENDING.md`.
