# CLAUDE.md — JobsAutopilot (`jobsautopilot.co`) Project Agent Guide

> **Start here before touching any file.** This repository is the engineering & product home of **JobsAutopilot** — *The Global Truth-First Career OS* (*"Aim sharp. Tailor truthfully. Apply in control."*).

---

## 1. Master Blueprint Navigation (Single Source of Truth)

Read the relevant Master Blueprint document before writing code or modifying architecture:

| File | Audience | Purpose |
| :--- | :--- | :--- |
| [00-EXECUTIVE-INDEX.md](Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md) | Management, Investors, Leads | Vision synthesis, Bullseye × BorderlessApply decision matrix, gstack 4-lens review ledger |
| [01-PRODUCT-PAPER.md](Docs/MASTER_BLUEPRINT/01-PRODUCT-PAPER.md) | Product, Management, GTM | Market thesis, 15 flagship features, personas, Country Packs, pricing, unit economics, GTM, kill gates |
| [02-TECHNICAL-PAPER.md](Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md) | Architects, Backend, Security | 15 ADRs, 6 Mermaid diagrams, vetted OSS catalog, Postgres 16+ DDL, algorithms, REST/SSE contracts, compliance |
| [03-UIUX-DESIGN-SYSTEM.md](Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md) | Frontend, Extension, Design | Archival Ledger × Flight Instrument identity, OKLCH `tokens.css`, `Calm`/`Command` density, wireframes, WCAG 2.2 AA, Arabic RTL |
| [04-BURST-AGENT-EXECUTION-PLAYBOOK.md](Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md) | Parallel Burst Dev Agents | Monorepo layout, 30 DAG-ordered tickets (`JA-001`..`JA-030`) across 6 waves with disjoint file ownership, prompts, Docker/env/evals |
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

1. **Zero Fabrication Lock:** Every generated resume claim and custom screening draft MUST cite verified `truth_node_ids[]` (`status IN ('confirmed', 'edited')`). Exports MUST invoke tenant-checked Postgres `SECURITY DEFINER` `assert_document_exportable(doc_id, require_compiled)` (`FALSE` pre-render, `TRUE` post-render/export, raising `EXPORT_BLOCKED_UNVERIFIED_CLAIM` → HTTP `422`). `promptfoo` fabrication gate MUST equal `0.0%`.
2. **Mandatory Human Submit Gate:** `apps/extension/` MUST contain ZERO `.click()` calls targeting final Submit buttons. Zero cloud-IP auto-apply bots. Always filter CSS-hidden / off-screen / `aria-hidden` honeypot fields. Pin Ed25519 public key at build time (`VITE_EXTENSION_ED25519_PUBLIC_KEY_B64`); enforce MV3 CSP `script-src 'self'; object-src 'self'`.
3. **Hard Platform Red Lines:** ZERO LinkedIn scraping or Easy Apply automation. ZERO Singpass or MyCareersFuture automated login/apply (Tier 0 Copy Kit only). ZERO CAPTCHA solving/bypassing. Never auto-answer EEO, criminal, legal attestation, or demographic fields.
4. **Prompt Injection Defense:** Strip HTML, hidden CSS, and Unicode control chars from all untrusted JDs; wrap in randomized `<UNTRUSTED_JD_{NONCE}>` delimiters; zero tools on extraction calls; schema-only output.
5. **Privacy & Global Compliance:** `FORCE ROW LEVEL SECURITY` enforced on every user, org, billing, LLM, inbound-email, and append-only audit table under `NOBYPASSRLS` role `ja_app`; GDPR/PDPA/DPDP purge sets `app.allow_gdpr_purge = 'true'` inside purge transaction; Ghost telemetry requires `n >= 15` distinct opted-in applicants; B2B2C analytics via `get_org_cohort_aggregate_metrics()` (`k >= 5` + small-n suppression); zero raw resume PII in logs; EU AI Act Art. 50 AI labels active; SG PDPC July 2026 AI-specific consent notices; India DPDP `age_confirmed_18` & Phase 3 readiness ahead of May 13, 2027; Saudi SDAIA SCCs + TRA.
6. **Code Hygiene & UI Standards:** Max 300 lines/file, max 40 lines/function, TypeScript `strict: true`, Zod/Pydantic validation on every trust boundary, 100% CSS logical properties (no physical `left`/`right` margins/paddings — Day-1 Arabic RTL), WCAG 2.2 AA, zero hype copy (`"Guaranteed job"`, `"Beat the ATS"`).
7. **Burst Agent Execution Discipline:** Claim exactly ONE ticket (`JA-001`..`JA-030`) at a time, stay strictly inside its `Disjoint File Ownership` list, obey its `Do NOT Touch` boundaries, and run its exact `Verification Gate` command before marking done.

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
