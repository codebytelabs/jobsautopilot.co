# PLAN.md — JobsAutopilot (`jobsautopilot.co`) Master Blueprint Orchestration

> **Method:** `/unlazy` v2 Orchestrated Depth Tree + `/graphify` Knowledge Graph + `/gstack` 4-Lens Review (CEO, Design, Eng, CSO) + `/ponytail` YAGNI Discipline.
> **Goal:** Produce the ultimate, zero-ambiguity Product Paper, Technical Paper, Silicon Valley UI/UX Design System, and Burst Dev Agent Execution Playbook — unifying `Bullseye` + `BorderlessApply` + verified Dec 2026 live market, OSS, design, and regulatory intelligence.

---

## 1. Shared Master Contract (Non-Negotiable Across All Leaves)

Every authoring leaf MUST adhere strictly to these locked canonical decisions — zero drift, zero contradictions, zero placeholders (`TODO`/`TBD`/`coming soon`):

1. **Product Identity:**
   - **Name & Domain:** **JobsAutopilot** (`jobsautopilot.co`)
   - **Tagline:** *"Aim sharp. Tailor truthfully. Apply in control."* — *"10 verified applications beat 200 spam blasts."*
   - **Category:** The Global Truth-First Career OS.
2. **Canonical Feature & Entity Naming:**
   - **Master Truth Ledger** (`truth_nodes`, `truth_evidence`) — atomic, user-confirmed facts; DB `SECURITY DEFINER` function `assert_document_exportable(doc_id, require_compiled)` hard-blocks any unverified claim.
   - **Aim Queue** (`job_scores`) — 3-Stage Match Funnel (`SQL Hard Filters <5ms` → `Hybrid pgvector HNSW + timescale/pg_textsearch BM25 RRF Top-60 <25ms` → `Deterministic 10-Dimension A–F Fit Rubric + Ghost Penalty`) + *"Why We Skipped N Jobs"* drawer.
   - **Ghost-Job Risk Engine** (`jobs`, `job_versions`, `ghost_signals`) — multi-signal heuristic + version repost tracking + crowdsourced anonymized employer reply telemetry from email auto-tracking.
   - **Official Visa Sponsor Engine** (`sponsor_registry`, `tracked_employers`, `employer_aliases`) — UK Home Office (daily CSV, ~125–128k rows), US USCIS CSV + DOL OFLC LCA XLSX (quarterly, FY26 553,859 determinations), NL IND (monthly HTML/KvK, ~13–13.7k), CA ESDC LMIA (quarterly CKAN API, ~7–8k/qtr), IE DETE (monthly XLSX, 8.3k+ companies), AU Home Affairs FOI PDFs + ABF Sanctioned Sponsors (monitoring Section 140GD live portal); SG COMPASS/FCF educational guidance ONLY (NO public EP register, NO Singpass/MCF automation!).
   - **Country Compliance Packs** (`packages/country-packs/{us,uk,de_dach,nl_eu,sg_apac,au,in,gulf_mena}/`) — deterministic JSON rulesets, RenderCV themes, work-auth taxonomies, legal consent texts, payment adapters, salary normalization.
   - **Dual-Lock Zero-Hallucination Tailoring Engine** — `Drafter LLM` → `Country Ruleset Linter` → `Deterministic Entity/Number/Date Verifier` → `Independent Fresh-Context Reviewer LLM` → `RenderCV v2.8+ / Typst` (`--network=none` sandboxed Docker) + `dolanmiu/docx` → `pdfplumber` ≥95% ATS token recall QA + auto-compaction on page overflow.
   - **4-Tier HITL Apply Engine:** `T0` Guided Copy Kit (Singpass/MCF & unsupported portals) · `T1` Deterministic WXT MV3 Adapters (Greenhouse, Lever, Ashby, Workday Shadow DOM + `data-automation-id`, SmartRecruiters, Recruitee, Personio) · `T2` Smart ARIA Autofill (fill-only, user submits) · `T3` Guided Email Apply (mobile-native). **Hard Invariant:** ZERO `.click()` calls on Submit buttons; ZERO cloud-IP auto-apply; ZERO LinkedIn scraping/Easy Apply bots; strict CSS-honeypot visibility filtering.
   - **Mobile-to-Desktop Apply Relay:** Mobile thumb-swipe + button parity triage → real-time sync / QR / 15-min PKCE magic relay to Desktop Apply Session.
   - **Zero-CASA Inbound Email Tracker:** `<uid_token>@track.jobsautopilot.co` on Cloudflare Email Routing & Workers ($0, zero Google CASA Tier 2 audit delay).
   - **Full Career Lifecycle:** Insider Connections / Warm Referral Finder, LinkedIn 14-Point Audit, Grounded Cover/DM Studio, 1-Click Interview Prep Dossier (+ Phase 2 `livekit/agents` voice mock interviews), Interactive Offer & Multi-Currency Negotiation Calculator, Skill-Gap Roadmap, and **$5/mo Post-Hire Career Radar**.
3. **Canonical Pricing & Anti-Dark-Pattern Rules:**
   - **Aim (Free):** $0 — Truth Ledger, unlimited Visa Sponsor Checker, Ghost-Job Checker, LinkedIn 14-Point Audit, Top 10 daily scored jobs, 3 tailored multi-country CVs/mo, basic autofill.
   - **30-Day Sprint Pass (One-Time, Zero Auto-Renew):** $39 (A/B test $29/$39/$49; PPP-adjusted via Razorpay/UPI in India & local Gulf pricing; explicit +14d extension $15).
   - **90-Day Job Hunt Pass (One-Time, Zero Auto-Renew):** $79.
   - **Pro Monthly (1-Click Cancel):** $29/mo.
   - **Career Radar (Post-Hire):** $5/mo (or $49/yr).
   - **B2B2C Cohort Packs:** $15–$25/seat (universities, bootcamps, outplacement, layoff sponsors) with **strict aggregate-only employer analytics** + consent-gated Coach Mode.
   - **Economics:** ~$0.0229 (prompt-cached) to ~$0.0361 (uncached) AI COGS per fully tailored verified app (output tokens never prompt-cached), ~$3.28–$4.10 (`~$3.45` mid) Pro Monthly & ~$4.58–$5.78 (`~$4.95` mid) Global Sprint variable COGS → **87–88%+ gross margin** (India PPP Sprint ₹1,299 / 60-CV cap → **67–73% GM**); break-even at ~5–10 paying users. Daily AI cap `$2.00/day` paid (`$0.25/day` free) + per-pass total LLM cap (`<=25%` of net purchase price).
4. **Canonical Vetted OSS Stack (100% Commercial-Safe Licenses — Verified 2026-12-03):**
   - Web/BFF: `Next.js 15` (App Router, TS strict), `Tailwind CSS v4`, `shadcn-ui/ui` (MIT, ~129.9k★), `dip/cmdk` (MIT, ~13.3k★), `TanStack/table` (MIT, ~28.7k★), `clauderic/dnd-kit` (MIT, ~17.9k★), `resend/react-email` (MIT, ~20.0k★), `Drizzle ORM`, `better-auth/better-auth` (MIT, ~31.0k★), `PostHog/posthog` Cloud (MIT core, ~41.3k★).
   - Python Engine/Workers: `FastAPI` (Python 3.12), `rendercv/rendercv` v2.8+ (MIT, ~18.1k★) + `typst/typst` (Apache-2.0, ~57.7k★), `dolanmiu/docx` (MIT, ~6.0k★), `docling-project/docling` (MIT, ~71.4k★), `jsvine/pdfplumber` (MIT, ~10.9k★), `mwilliamson/mammoth.js` (BSD-2-Clause, ~6.4k★).
   - Workflows: `hatchet-dev/hatchet` (MIT, ~8.4k★, Postgres-native polyglot TS+Python DAG + per-ATS rate limiting); runner-up `triggerdotdev/trigger.dev` (Apache-2.0, ~16.9k★).
   - Database & Search: `PostgreSQL 16+` (`ap-southeast-1` primary) + `pgvector/pgvector` (PG License, ~23.9k★) + `timescale/pg_textsearch` (PG License, ~4.1k★, BM25!) + `pg_trgm` + RLS.
   - AI & Evals: `vercel/ai` (Apache-2.0, ~28.3k★) + `pydantic/pydantic-ai` (MIT, ~21.5k★) + `langfuse/langfuse` (MIT core, ~38.2k★) + `promptfoo/promptfoo` (MIT, ~28.0k★).
   - Extension & Canary QA: `wxt-dev/wxt` (MIT, ~10.8k★), `microsoft/playwright` (Apache-2.0, ~101.7k★), `browserbase/stagehand` (MIT, ~26.2k★, CI canary & Phase 2 local/DOM learning ONLY).
   - Ingestion & Taxonomies: 7 Tier-1 Keyless ATS APIs seeded via `elliottdehn/open-jobs` (CC0-1.0) + `kalil0321/ats-scrapers` (MIT) + `Riley-Dorrington/job-board-aggregator` (MIT); `O*NET` (CC-BY 4.0) + `ESCO` (EU Open Data); `speedyapply/JobSpy` (MIT, ~4.9k★, secondary optional ONLY).
   - Phase 2 Voice Mock Interviews: `livekit/agents` (Apache-2.0, ~15.5k★).
   - **EXPLICITLY BANNED (Document Why!):** `pymupdf/PyMuPDF` (AGPL-3.0), `xitanggg/open-resume` (AGPL-3.0 + stale), `Skyvern-AI/skyvern` (AGPL-3.0), `paradedb/paradedb` (AGPL-3.0), `inngest/inngest` self-host (SSPL-1.0), `datalab-to/marker` weights (Modified OpenRAIL-M $5M commercial cap), `PlasmoHQ/plasmo` (stagnant), `BerriAI/litellm` proxy Day-1 (2026 supply-chain compromises + critical CVEs), `SimplifyJobs/*` (no license — All Rights Reserved).
5. **Canonical Design Identity:**
   - **Theme:** *"Archival Ledger × Flight Instrument"* — Light (`Archival Vellum` `#F9F9F7`) & Dark (`Cockpit Obsidian` `#0B0D11`), OKLCH tokens, Signal Emerald (`#0B704E`/`#34D399`), Focal Cobalt (`#1849D6`/`#5B8BFF`), Gate Amber (`#9A4B06`/`#FBBF24`), Alert Crimson (`#B91C1C`/`#F87171`).
   - **Typography:** `Geist` + `Newsreader` (optical serif) + `JetBrains Mono` + `IBM Plex Sans Arabic`.
   - **Adaptive Density:** `Calm` (default PMET/mobile) ↔ `Command` (`Cmd+.` power-user tech/keyboard).
   - **WCAG 2.2 AA + Day-1 Arabic RTL CSS Logical Properties.**
6. **Canonical Regulatory Guardrails (Verified Dec 2026):**
   - EU AI Act: Candidate-side out of Annex III employer high-risk scope; **Article 50 transparency LIVE (Aug/Dec 2026)**.
   - Singapore PDPC: March 2024 AI Recommendation + **July 20, 2026 GenAI Guidelines** (AI-specific consent notices, zero LLM training, no scraping behind digital barriers).
   - India DPDP Act 2023 & Rules 2025: Phase 2 Consent Managers live Nov 13, 2026; **Phase 3 full enforcement May 13, 2027**.
   - Saudi PDPL: Fully enforced since Sept 14, 2024 (SDAIA SCCs + TRA for cross-border cloud/LLM). UAE Federal PDPL Exec Regs still unpublished (DIFC/ADGM enforced).
   - NYC Local Law 144: Candidate self-service out of scope.
7. **Canonical Verified 2026 Market Citations (Zero Unverified Claims):**
   - Greenhouse Real Talent (GA Feb 2026, IPQS + CLEAR): >10.2M fraud checks, 25% (1 in 4) flagged, ~3% (1 in 33) failed verification.
   - Greenhouse 2026 Employer Report: 90% of U.S. employers believe they mistakenly rejected real candidates due to fake/AI-slop applications; +411% applications/recruiter since 2022; ~194 apps/hire; 18–22% ghost jobs (~19% Q2 2026); 1 in 3 openings close with 0 hires; 61–63% candidate ghosting post-interview; 70% hiring managers trust AI vs 8% job seekers calling it fair.
   - Ashby: 82% filled / 18% unfilled on direct ATS (vs higher board ghost rates); +182% apps/hire since 2021 (~291–300+).
   - LinkedIn: 11,000 applications/min (+45% YoY, NYT/LinkedIn mid-2025 baseline); Nov 3, 2025 User Agreement bans auto-apply bots; Proxycurl shut down July 2025; ProAPIs permanent injunction Sept 16, 2026.
   - Hiring.cafe: 2M+ MAU organically ($6.8M pre-seed); OpenAI Jobs Platform missed mid-2026 launch window (unshipped late 2026).

---

## 2. Orchestrated Depth Tree & Disjoint File Ownership

| Leaf ID | Owner Role | Disjoint Target File(s) | Gates File |
| :--- | :--- | :--- | :--- |
| **Leaf 1** | Product Strategist & VC Partner | `Docs/MASTER_BLUEPRINT/01-PRODUCT-PAPER.md` | `gates/leaf-01-product.md` |
| **Leaf 2** | Principal Systems Architect | `Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md` | `gates/leaf-02-technical.md` |
| **Leaf 3** | Staff Design Systems Architect | `Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md` | `gates/leaf-03-uiux.md` |
| **Leaf 4** | Principal DevEx & Agent Ops Lead | `Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md` | `gates/leaf-04-playbook.md` |
| **Parent Integration** | Orchestrator (Main Session) | `Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md`, `CLAUDE.md`, `graphify-out/*`, Artifact Handoff | `GATES.md` |

---

## 3. Status Log
- `[2026-12-03 18:15]` Phase 1 DONE: Full sweep of legacy `Docs/` (2,239 lines) + Initial Graphify pass (25 nodes, 40 edges, 4 clusters).
- `[2026-12-03 18:24]` Phase 2 DONE: All 4 parallel live research subagents completed (Competitors, OSS Scout, UI/UX Architect, Regulatory/Visa/Anti-Bot).
- `[2026-12-03 18:26]` Phase 3 DONE: `PLAN.md`, `GATES.md`, and 4 disjoint leaf gate files locked; parallel leaf authoring & leaf gates passed.
- `[2026-12-03 19:14]` Phase 4 DONE: Executed gstack 4-lens adversarial audit (CEO, Design, Eng, CSO), resolved all 12 P0 blockers & 9 P1 refinements across `01`–`04` & `CLAUDE.md` (`RESIDUAL_DRIFT_TOTAL=0`, all 4 leaf gate suites `ALL MET`), authored `00-EXECUTIVE-INDEX.md`.
- `[2026-12-03 19:16]` Phase 5 DONE: Rebuilt full Graphify knowledge graph (62 nodes, 114 edges, 6 communities), persisted 3 durable memories via `agentmemory`, updated `GATES.md`, and prepared `MASTER_BLUEPRINT_HANDOFF.md`.
