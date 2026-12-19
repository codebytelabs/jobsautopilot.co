# JobsAutopilot — Investor One-Pager

> **Status:** Closed Beta Live — Raising post-PMF proof  
> **Tagline:** Borderless, Fact-Locked Career Infrastructure — Built for Trust, Not Spam.  
> **Live Pages:** `/investors` · `/studio` · `/pricing` · `/compare/aiapply` · `/compare/kickresume` · `/compare/jobright`

---

## 1. Problem

Job-search AI tools have shifted from helpful drafting aids into high-churn "auto-apply" funnels that erode trust on both sides of the hiring market:

- **Hallucinated claims:** Aggressive LLM rewriting invents skills, tools, or metrics candidates must scrub before interviews.
- **Dark-pattern lock-in:** Proxy-routed inboxes and recurring subscriptions have triggered public complaints about lost interview threads and unexpected renewals (notably AIApply).
- **Hidden caps & broken layouts:** "Unlimited" plans introduce mid-cycle AI lockouts, while decorative two-column templates scramble legacy enterprise ATS parsers (notably Kickresume).
- **US-centric bias:** Gated post-login pricing and US-only conventions ignore Letter vs A4, regional compliance norms, and emerging-market purchasing power (notably Jobright).

## 2. Solution

JobsAutopilot is a **fact-locked AI CV Studio and Human-in-the-Loop (HITL) Global Job Autopilot**:

1. **Single Base CV → Verified Fact Ledger:** Candidates upload once (DOCX/RTF parsing runs locally on-device). Every tailored bullet, skill, and metric traces strictly back to verified facts.
2. **Global Formatting Engine:** 5 RenderCV-inspired single-column ATS themes (`sb2nov`, `engineeringresumes`, `harvard`, `ink`, `classic`) compiled to PDF, DOCX, LaTeX (`.tex`), RenderCV YAML, and JSON Resume across 8 canonical archetypes (`americas_letter`, `uk_commonwealth_a4`, `eu_dach_a4`, `eu_nordic_benelux_a4`, `mena_gcc_a4`, `apac_metrics_a4`, `oceania_a4`, `global_universal_a4`).
3. **Freshness-Gated Discovery:** Live polling across Greenhouse, Lever, Ashby, SmartRecruiters, and Recruitee boards with automatic stale-role purging (`maxAgeDays = 45`).
4. **Anti-Dark-Pattern Monetization:** Free Explorer (`$0`, 3 watermark-free exports), Starter (`$12/mo` · India PPP `₹399/mo`), one-time zero-auto-renew Sprint Passes (`$39` 30-day · `$79` 90-day), and Pro (`$29/mo`, 1-click cancel, 7-day fair refund).

## 3. Product Proof (Verified in Repo & Live Runtime)

- **Cataloged ATS Boards:** 112 board entries across 5 ATS providers (`apps/web/src/lib/jobs/live-boards-catalog.ts`).
- **CV Engine:** 5 RenderCV themes (`packages/core/src/tailoring/rendercv-yaml.ts`) and 8 canonical regional archetypes (`packages/core/src/country/archetype-resolver.ts`).
- **Live Public Endpoints:**
  - `GET /api/public/status` — Runtime service & persistence health status.
  - `GET /api/public/digest-preview` — Live investor/beta digest preview payload.
  - `GET /api/public/jobs/live` — Live ATS feed with per-board status and stale-role purge counts.
  - `GET /api/public/cv/templates` — Public `.tex`, `.html`, and `.docx` archetype starter generator.
  - `GET /api/public/guest-quota` — Transparent metering check for Free Explorer exports.
  - `POST /api/public/telemetry` — Privacy-safe funnel event ingestion.
- **Live Investor Surface:** `/investors` renders server-side (`revalidate = 300`) pulling live role counts, active boards, and stale ghost purge stats from `getLiveJobs({ maxAgeDays: 45 })`. If the upstream feed fails, the UI reports `Unavailable` without fabricating fallback numbers.

## 4. Defensible Moat

- **Fact-Locked Trust Graph:** Structurally constrains tailoring to a verified Base CV Fact Ledger instead of unconstrained generation.
- **Borderless Format Coverage:** Native Letter/A4, multi-script/RTL support, and PPP pricing designed from day one for global candidates rather than bolted onto a US-only feed.
- **Candidate-Owned Workflows:** Candidates apply via their own browser and personal email with HITL review — eliminating platform-inbox lock-in and building durable word-of-mouth against recurring-billing backlash.
- **Four Deterministic Engine Moats (V14):**
  1. **Posting Prompt-Injection Guard:** Strips hidden HTML/CSS blocks, zero-width/bidi controls, and Unicode Tag characters (`U+E0000–U+E007F`), decodes concealed instructions, and flags mixed-script homoglyphs and agent-targeted traps before ingestion.
  2. **Verbatim Work-Auth Eligibility Gate:** Scans postings for exact citizenship, permanent-residency, security-clearance, and no-sponsorship clauses, extracts the verbatim disqualifying sentence, and flags high-risk sectors when silence cannot be treated as permission.
  3. **Echo-Trap & AI-Cliché Detector:** Flags 5+ word job-description phrase lifts, echoed informal posting buzzwords, and common AI cover-letter clichés while promoting forward-looking, fact-grounded task-solving drafts.
  4. **Post-Export PDF ATS Parseability Verifier:** Runs deterministic `pdf-lib` inspection on every exported PDF (valid structure, readable text layer/fonts, page budget, upload size limits) and emits `X-ATS-Verified`, `X-ATS-Parse-Score`, and `X-ATS-Page-Count` headers.

## 5. Verified Private Market Comps

| Company | Capital / Reported Scale | Stage & Source | Wedge vs JobsAutopilot |
| --- | --- | --- | --- |
| **AIApply** | $546K | Haatch SH01 filing | Proxy email & subscription lock-in vs user-owned inbox + Sprint Passes |
| **Simplify** | $4.2M | YC / Seed reported | Autofill extension vs fact-locked multi-region CV compiler + Role Loops |
| **Jobright** | $7.7M · $10M ARR (Oct '26) | Public press reports | US-first feed vs borderless Letter/A4 archetypes & PPP pricing |
| **Teal** | $7.5M | Series A reported | Resume tracker SaaS vs live ATS freshness gate + HITL Quick-Fill |

*Honesty note: Figures above reflect cited public filings and press reports for competitors — NOT JobsAutopilot traction or revenue. JobsAutopilot is currently in Closed Beta prior to a priced pre-seed round.*

## 6. Unit Economics Target

- **Target Gross Margin:** `~95%` at **$0 GPU burn** (serverless web hosting + stateless API-based inference + on-device DOCX/RTF parsing).
- **Predictable Cost Envelope:** Explicit export caps per tier (3 free, 50/mo Starter, 120 30-Day Sprint, 360 90-Day Pass, 150/mo Pro) prevent uncapped inference liability on nominally "unlimited" plans.
- **No Auto-Renew Support Drag:** Fixed-term Sprint Passes and 1-click cancellation minimize chargeback risk and refund overhead.

## 7. Beta Milestones & Pre-Seed Gate

Rather than raising on projected spreadsheets, pre-seed outreach is gated on three verifiable Closed Beta signals:

1. **200–500 WAU:** Repeat weekly candidates running parallel Role Loops across 2+ global regions.
2. **20–50 Paid Sprint Passes:** Verified paid conversion to zero-auto-renew `$39` / `$79` passes and PPP Starter plans.
3. **5–10 Interview Callbacks:** Candidate-reported interviews attributable to fact-locked tailored CV packets.

## 8. Technical Readiness Checklist

- [x] Strict TypeScript monorepo (`@ja/web`, `@ja/core`, `@ja/ui`, `@ja/country-packs`).
- [x] Public SEO & discoverability (`/investors`, `/compare/*`, `/pricing`, `sitemap.ts`, `llms.txt`, `BreadcrumbList` JSON-LD).
- [x] Graceful degradation on live ATS fetch errors (zero fabricated fallback counts).
- [x] Zero PII / zero API keys committed; on-device document parsing option for DOCX/RTF.
- [ ] Postgres persistence verification for telemetry/beta-feedback in production (parallel track).
- [ ] External live beta proof milestones (200–500 WAU, 20–50 paid passes, 5–10 callbacks).
