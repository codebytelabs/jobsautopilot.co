# CLAUDE.md — JobsAutopilot (`jobsautopilot.co`) Project Agent Guide

> **Start here before touching any file.** This repository is the engineering & product home of **JobsAutopilot** — *Multi-Profile Global Job Hunting on Autopilot* (*"Upload once. Spin up Role Loops. Let Autopilot re-stitch and apply 24/7."*).

---

## 1. Master Blueprint Navigation (Single Source of Truth)

Read `05-AUTOPILOT-V2-BURST-SPEC.md` FIRST before writing code or modifying UI/architecture:

| File | Audience | Purpose |
| :--- | :--- | :--- |
| [05-AUTOPILOT-V2-BURST-SPEC.md](Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md) | **ALL Burst Agents (READ FIRST)** | **ACTIVE SUPERSEDING SPEC (v2.0)**: Multi-Profile Role Loops, Dynamic CV Re-Stitcher, Linear/Vercel sans UI, 5-tab nav, 12 disjoint tickets (`AP-01`..`AP-12`) |
| [00-EXECUTIVE-INDEX.md](Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md) | Management, Investors, Leads | Vision synthesis, Bullseye × BorderlessApply decision matrix, gstack 4-lens review ledger |
| [01-PRODUCT-PAPER.md](Docs/MASTER_BLUEPRINT/01-PRODUCT-PAPER.md) | Product, Management, GTM | Market thesis, 15 underlying engine capabilities, Country Packs, pricing, unit economics, GTM |
| [02-TECHNICAL-PAPER.md](Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md) | Architects, Backend, Security | 15 ADRs, Mermaid diagrams, vetted OSS catalog, Postgres 16+ DDL, algorithms, REST/SSE contracts |
| [03-UIUX-DESIGN-SYSTEM.md](Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md) | Frontend, Extension, Design | OKLCH `tokens.css` variables, RTL Arabic baseline, WCAG 2.2 AA (aesthetic superseded by `05-AUTOPILOT-V2-BURST-SPEC.md`) |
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

1. **Zero Fabrication Lock:** Every re-stitched resume claim and screening answer MUST cite verified `truth_node_ids[]` / real Base CV facts (`status IN ('confirmed', 'edited')`). Server exports invoke tenant-checked Postgres `SECURITY DEFINER` `assert_document_exportable(doc_id, require_compiled)` (`EXPORT_BLOCKED_UNVERIFIED_CLAIM` -> HTTP `422`). `promptfoo` fabrication gate MUST equal `0.0%`.
2. **Hybrid Autopilot & Extension Rails:** Tier-1 public ATS endpoints support 24/7 Hybrid Autopilot (`full_autopilot` or `dream_review` below threshold) while Dream Roles (`92%+`), Workday portals, CAPTCHAs, login walls, and EEO/legal attestations cleanly pause into `Needs 1-Click Action`. `apps/extension/` MUST contain ZERO `.click()`/`.submit()`/`requestSubmit()` targeting Submit controls, always filter CSS-hidden / off-screen / `aria-hidden` honeypot fields, pin `VITE_EXTENSION_ED25519_PUBLIC_KEY_B64`, and enforce MV3 CSP `script-src 'self'; object-src 'self'`.
3. **Hard Platform Red Lines:** ZERO LinkedIn scraping or Easy Apply automation. ZERO Singpass or MyCareersFuture automated login/apply (Tier 0 Copy Kit only). ZERO CAPTCHA solving/bypassing. Never auto-answer EEO, criminal, legal attestation, or demographic fields.
4. **Prompt Injection Defense:** Strip HTML, hidden CSS, and Unicode control chars from all untrusted JDs; wrap in randomized `<UNTRUSTED_JD_{NONCE}>` delimiters; zero tools on extraction calls; schema-only output.
5. **Privacy & Global Compliance:** `FORCE ROW LEVEL SECURITY` enforced on every user, org, billing, LLM, inbound-email, loop, and append-only audit table under `NOBYPASSRLS` role `ja_app`; GDPR/PDPA/DPDP purge sets `app.allow_gdpr_purge = 'true'` inside purge transaction; Ghost telemetry requires `n >= 15` distinct opted-in applicants; B2B2C analytics via `get_org_cohort_aggregate_metrics()` (`k >= 5` + small-n suppression); zero raw resume PII in logs; EU AI Act Art. 50 AI labels active; SG PDPC July 2026 AI-specific consent notices; India DPDP `age_confirmed_18` & Phase 3 readiness ahead of May 13, 2027; Saudi SDAIA SCCs + TRA.
6. **Code Hygiene & Consumer UI Standards:** Max 300 lines/file (target `<= 240`), max 40 lines/function (target `<= 35`), TypeScript `strict: true`, Zod/Pydantic validation on every trust boundary, 100% CSS logical properties (no physical `left`/`right` margins/paddings — Day-1 Arabic RTL), WCAG 2.2 AA, `Geist` geometric sans everywhere (zero `font-serif` in UI), and plain-English consumer copy (never expose `"Truth Ledger"`, `"Human Submit Gate"`, `"8 Country Packs"`, or `"Fabrication Gate"` in primary v2 UI).
7. **Burst Agent Execution Discipline:** Claim exactly ONE active ticket (`AP-01`..`AP-12` in `05-AUTOPILOT-V2-BURST-SPEC.md` or historical `JA-*` in `04-*`), stay strictly inside its `Owned Files` list, obey all `Off-Limits Files` boundaries (protecting existing tests), and run its exact `Verification Command` before marking done.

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
