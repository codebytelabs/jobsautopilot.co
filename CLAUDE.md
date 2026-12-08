# CLAUDE.md — JobsAutopilot (`jobsautopilot.co`) Project Agent Guide

> **Start here before touching any file.** This repository is the engineering & product home of **JobsAutopilot** — *Multi-Profile Global Job Hunting on Autopilot* (*"Upload once. Spin up Role Loops. Let Autopilot re-stitch and apply 24/7."*).

---

## 1. Master Blueprint Navigation (Single Source of Truth)

Read `09-CV-CRAFT-AND-STUDIO-V6-BURST-SPEC.md`, `08-MARKET-READY-V5-BURST-SPEC.md`, `07-BRAND-UIUX-V4-BURST-SPEC.md`, and `06-GLOBAL-STUDIO-V3-BURST-SPEC.md` FIRST before writing code or modifying UI/architecture:

| File | Audience | Purpose |
| :--- | :--- | :--- |
| [09-CV-CRAFT-AND-STUDIO-V6-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/09-CV-CRAFT-AND-STUDIO-V6-BURST-SPEC.md) | **ALL Burst Agents (READ FIRST)** | **ACTIVE CV CRAFT & STUDIO V6 SPEC (v6.0)**: `"Studio"` naming cleanup, Canonical CV IR, natural summaries & categorized skills, RenderCV 2.8 Typst bridge + 5-theme `pdf-lib` fallback, publication `.docx`, Jake's LaTeX + escaped Print HTML, 1:1 WYSIWYG `PaperCvSheet` (`CV-01`..`CV-08`) |
| [08-MARKET-READY-V5-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/08-MARKET-READY-V5-BURST-SPEC.md) | **ALL Burst Agents** | **MARKET-READY LAUNCH SPEC (v5.0)**: Fact-Locked LLM tailoring, real server `.pdf` export, 120+ global ATS boards, inline Paper CV editor & ATS X-Ray, honest HITL rails, STAR Interview Prep, Warm Referrals, 4-tier Sprint/PPP pricing, Better Auth UI & Cloud State Sync (`MR-01`..`MR-12`) |
| [07-BRAND-UIUX-V4-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/07-BRAND-UIUX-V4-BURST-SPEC.md) | **ALL Burst Agents** | **ACTIVE BRAND & UI/UX SPEC (v4.0)**: `<BrandLogo />` (`Flight Director Delta`), unified OKLCH `Archival Vellum × Cockpit Obsidian` tokens, `bg-cobalt-btn text-ink-on-cobalt`, semantic telemetry, `Calm`↔`Command` + `Cmd+K`, unified Nav IA (`BU-01`..`BU-10`) |
| [06-GLOBAL-STUDIO-V3-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/06-GLOBAL-STUDIO-V3-BURST-SPEC.md) | **ALL Burst Agents** | **ACTIVE ARCHITECTURE & STUDIO SPEC (v3.0)**: Audit P0-1..P0-5 fixes, 249-country Global Atlas, Multi-Standard CV Compiler (`PDF/DOCX/TEX/MD`), Spatial Studio (`/studio`), 14 disjoint tickets (`GS-01`..`GS-14`) |
| [05-AUTOPILOT-V2-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md) | Reference (v2 Baseline) | 5-tab workspace baseline, `0005_profile_loops.sql`, Dual-Mode `AutopilotProvider` (`AP-01`..`AP-12`) |
| [PRE-BETA-PENDING.md](Docs/PRE-BETA-PENDING.md) | Release / Beta Leads | Explicitly deferred Pre-Beta items (Better Auth UI & Stripe/Razorpay Subscription paywalls) |
| [00-EXECUTIVE-INDEX.md](Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md) | Management, Investors, Leads | Vision synthesis, Bullseye × BorderlessApply decision matrix, gstack 4-lens review ledger |
| [01-PRODUCT-PAPER.md](Docs/MASTER_BLUEPRINT/01-PRODUCT-PAPER.md) | Product, Management, GTM | Market thesis, 15 underlying engine capabilities, Country Packs, pricing, unit economics, GTM |
| [02-TECHNICAL-PAPER.md](Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md) | Architects, Backend, Security | 15 ADRs, Mermaid diagrams, vetted OSS catalog, Postgres 16+ DDL, algorithms, REST/SSE contracts |
| [03-UIUX-DESIGN-SYSTEM.md](Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md) | Frontend, Extension, Design | OKLCH `tokens.css` variables, RTL Arabic baseline, WCAG 2.2 AA (aesthetic superseded by `07-BRAND-UIUX-V4-BURST-SPEC.md`) |
| [04-BURST-AGENT-EXECUTION-PLAYBOOK.md](Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md) | Historical Wave 0–5 Ledger | Foundation tickets `JA-001`..`JA-030`, monorepo setup & verification harnesses |
| [graphify-out/GRAPH_REPORT.md](graphify-out/GRAPH_REPORT.md) | All Agents | Persistent knowledge graph (`graph.json`, interactive `graph.html`) across all specs & architecture |

---

## 2. Locked Production Tech Stack (100% Permissive Commercial OSS)

- **Web & BFF:** `Next.js 15` (App Router, TypeScript `strict: true`), `Tailwind CSS v4`, `shadcn-ui/ui` (`dip/cmdk`, `TanStack/table`, `clauderic/dnd-kit`, `resend/react-email`), `Drizzle ORM`, `better-auth/better-auth` (in-Postgres), `Stripe` (Cards/PayNow) + `Razorpay` (India pack), `PostHog/posthog` Cloud.
- **Python Engine & Rendering:** `FastAPI` (Python 3.12), `rendercv/rendercv` v2.8+ + `typst/typst` (`--network=none` sandboxed Docker worker), `dolanmiu/docx` (`.docx` export), `unjs/unpdf` / `jsvine/pdfplumber` + `mwilliamson/mammoth.js` fast parse, `docling-project/docling` complex/OCR fallback.
- **Workflows & Queues:** `hatchet-dev/hatchet` (MIT, Postgres-native polyglot TS+Python DAG + per-ATS-host rate limiting).
- **Database & Search:** `PostgreSQL 16+` (`ap-southeast-1` primary) + `pgvector/pgvector` + `timescale/pg_textsearch` (BM25, PostgreSQL License) + `pg_trgm` + Row-Level Security (RLS) + `O*NET` / `ESCO` skills tables.
- **AI, Tracing & Evals:** `vercel/ai` (TS) + `pydantic/pydantic-ai` (Python) + `langfuse/langfuse` (OTel) + `promptfoo/promptfoo` (CI eval gates).
- **Chrome Extension (MV3) & Canary QA:** `wxt-dev/wxt` (Shadow DOM HUD with `:host` reset + Tailwind v4 `@property` hoisting), `microsoft/playwright` + `browserbase/stagehand` (CI DOM-drift canaries & Phase 2 unknown-form learning only).
- **Storage & Zero-CASA Email Tracking:** `Cloudflare R2` (5-min pre-signed URLs) + `Cloudflare Email Routing & Workers` (`<uid_token>@track.jobsautopilot.co`).
- **Phase 2 Voice Mock Interviews:** `livekit/agents` (Apache-2.0).

---

## 3. Explicitly Banned Dependencies (NEVER Install)

| Repo / Tool | Reason Banned | Approved Replacement |
| :--- | :--- | :--- |
| `pymupdf/PyMuPDF` | **AGPL-3.0** commercial copyleft trap | `docling-project/docling` (MIT) + `jsvine/pdfplumber` (MIT) |
| `xitanggg/open-resume` | **AGPL-3.0** + abandoned (Oct 2024) | `docling` + `rendercv` / `typst` |
| `Skyvern-AI/skyvern` | **AGPL-3.0** commercial copyleft trap | `wxt-dev/wxt` (MIT) + `browserbase/stagehand` (MIT) |
| `paradedb/paradedb` (`pg_search`) | **AGPL-3.0** Community license | `timescale/pg_textsearch` (PostgreSQL License) |
| `inngest/inngest` (self-host) | **SSPL-1.0** non-OSI self-host engine | `hatchet-dev/hatchet` (MIT) or `triggerdotdev/trigger.dev` (Apache-2.0) |
| `datalab-to/marker` | **Modified OpenRAIL-M** weights ($5M commercial cap) | `docling-project/docling` (100% MIT) |
| `PlasmoHQ/plasmo` | Stagnant (no releases since May 2025) | `wxt-dev/wxt` (MIT, Vite MV3) |
| `BerriAI/litellm` (Day-1 proxy) | Two 2026 supply-chain breaches + critical proxy CVEs | Native `vercel/ai` + `pydantic-ai` + `langfuse` |
| `SimplifyJobs/*` | No license (All Rights Reserved) | `elliottdehn/open-jobs` (CC0-1.0) + `kalil0321/ats-scrapers` (MIT) |

---

## 4. Non-Negotiable Engineering & Safety Invariants

1. **Zero Fabrication & Scope-Inflation Lock:** Every tailored resume claim, cover letter, and screening answer MUST pass whole-number, whole-token (including short tech tokens `Go`, `AI`, `R`, `C#`), and **5-rung Verb Scope Hierarchy** verification (`verify_bullet` / `verifyBulletFacts`) with zero `[Loop]` bracket tags inside CV text. Server exports invoke `assert_document_exportable(doc_id, require_compiled)` (`EXPORT_BLOCKED_UNVERIFIED_CLAIM` -> HTTP `422`). The 160-case fabrication eval gate MUST equal `0.0%` leaks.
2. **Honest Lifecycle & Extension Quick-Fill Rails:** Never claim fake `"Auto-applied 24/7"` server submissions on public ATS boards that require employer API keys; use honest `Packet Prepared -> 1-Click Quick-Fill -> Submitted` states. `apps/extension/` MUST contain ZERO `.click()`/`.submit()`/`requestSubmit()` targeting Submit controls, filter hidden/off-screen/`aria-hidden` honeypots, pin `VITE_EXTENSION_ED25519_PUBLIC_KEY_B64`, and never trust client-supplied `x-ja-platform-role` headers on `/api/v1/admin/*`.
3. **Hard Platform Red Lines:** ZERO LinkedIn scraping or Easy Apply automation. ZERO Singpass or MyCareersFuture automated login/apply (Tier 0 Copy Kit only). ZERO CAPTCHA solving/bypassing. Never auto-answer EEO, criminal, legal attestation, or demographic fields.
4. **Prompt Injection Defense:** Strip HTML, hidden CSS, and Unicode control chars from all untrusted JDs; wrap in randomized `<UNTRUSTED_JD_{NONCE}>` delimiters; zero tools on extraction calls; schema-only output.
5. **Privacy & Borderless Global Standards:** Never restrict UI country/currency pickers to a hardcoded 8-country list — expose all 249 ISO countries, macro-regions, custom cities, and 32+ currencies via `@ja/core/country` while resolving regional CV archetypes (`Letter` vs `A4`, section order, compliance strips) automatically under the hood. `FORCE ROW LEVEL SECURITY` enforced on every user, org, billing, LLM, inbound-email, loop, and audit table under `NOBYPASSRLS` role `ja_app`.
6. **Code Hygiene & Consumer UI Standards:** Max 300 lines/file (target `<= 240`), max 40 lines/function (target `<= 35`), TypeScript `strict: true`, Zod/Pydantic validation on every trust boundary, 100% CSS logical properties (no physical `left`/`right` margins/paddings — Day-1 Arabic RTL), WCAG 2.2 AA (`bg-cobalt-btn text-ink-on-cobalt` on solid primary CTAs — never `bg-cobalt text-surface`), `Newsreader` editorial display headlines & Classic CV names, `Geist` UI chrome, `JetBrains Mono` telemetry, and plain-English consumer copy.
7. **Burst Agent Execution Discipline:** Claim exactly ONE active ticket (`BU-01`..`BU-10` in `07-BRAND-UIUX-V4-BURST-SPEC.md` or `GS-01`..`GS-14` in `06-GLOBAL-STUDIO-V3-BURST-SPEC.md`), stay strictly inside its `Owned Files` list, obey all `Off-Limits Files` boundaries (protecting existing tests), and run its exact `Verification Command` before marking done.

---

## 5. Skill & Workflow Routing

- Product strategy / scope review → `/plan-ceo-review`
- Architecture / pipeline lock → `/plan-eng-review`
- UI/UX visual audit & design system → `/plan-design-review` or `/design-review`
- Full multi-lens review gauntlet → `/autoplan`
- Security & OWASP hardening → `/cso`
- Systematic bug investigation → `/investigate`
- Browser QA & visual verification → `/qa` or `/browse`
- Knowledge graph query / refresh → `/graphify Docs --update` or `/graphify query "<question>"`
- Exhaustive gate-backed execution → `/unlazy` (`node ~/.gemini/config/plugins/unified-skills-plugin/skills/unlazy/scripts/gate-check.mjs`)
- Minimal YAGNI code discipline → `/ponytail`
- Pre-landing diff & release → `/review` then `/ship`
