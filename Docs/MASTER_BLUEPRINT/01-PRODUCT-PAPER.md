# JobsAutopilot (`jobsautopilot.co`) — Master Product Paper & Category Strategy

> **Document Class:** Executive Product Strategy, Market Thesis & Commercial Blueprint  
> **Product Identity:** **JobsAutopilot** (`jobsautopilot.co`) — *The Global Truth-First Career OS*  
> **Core Promise:** *"Aim sharp. Tailor truthfully. Apply in control."* — *"10 verified applications beat 200 spam blasts."*  
> **Date:** December 3, 2026 · **Status:** Canonical Production Blueprint (v1.0)  
> **Synthesizes:** *Bullseye* (APAC/Gulf PMET & Truth Ledger Architecture) × *BorderlessApply* (Global Cross-Border Visa, Direct ATS & RenderCV Compliance Engine) × Live December 2026 Market, Regulatory & Competitive Intelligence

---

## 1. Executive Thesis & The Billion-Dollar Category Opportunity

### 1.1 The Late-2026 Market Inflection: The Collapse of "Spray-and-Pray"

The global white-collar hiring market has crossed a structural breaking point. Between 2022 and late 2026, generative AI collapsed the marginal cost of *submitting* a job application to near zero, while doing nothing to increase the bandwidth of human hiring teams. The predictable result is a market-wide tragedy of the commons that has broken both sides of the labor market simultaneously:

| Verified Market Benchmark (Late 2026) | Metric | Source / Verification |
| :--- | :--- | :--- |
| **Application Volume Explosion** | **+411% applications per recruiter** since 2022; **~194 applications per hire** (per 1,000 apps: ~75 screened → 32 first interviews [3.2%] → 5 hires) | Greenhouse 2026 Employer Report |
| **Direct ATS Application Surge** | **+182% applications per hire** since 2021 (**~291–300+ apps/hire**); interview-to-offer rate **7.3% tech / 10.4% business** | Ashby Talent Benchmarks |
| **LinkedIn Submission Velocity** | **11,000 applications per minute** (~15.8M/day), **+45% YoY** | LinkedIn / NYT Baseline |
| **Fraud & AI-Slop Quarantine** | **>10.2M fraud checks** run; **25% (1 in 4) candidates flagged** for review; **~3% (1 in 33)** failed verification | Greenhouse Real Talent (GA Feb 2026, IPQS + CLEAR) |
| **Employer False-Rejection Crisis** | **90% of U.S. employers** believe they mistakenly rejected real, qualified candidates because their applications looked fake or AI-generated | Greenhouse 2026 Employer Report |
| **Ghost-Job Contamination** | **18%–22% ghost jobs** (~19% Q2 2026); **1 in 3 (~33%)** openings close with zero hires; **~27%** estimated US LinkedIn ghost rate; **43%** of employers admit not actively trying to fill some live listings | Greenhouse 2026, Clarify Capital, ResumeUp.ai, Resume Builder (40% posted fake listing in past year) |
| **Direct ATS Quality Advantage** | **82% filled / 18% unfilled** on direct modern ATS boards across >22,000 jobs — dramatically outperforming aggregator job boards | Ashby Direct-ATS Dataset |
| **Candidate Distrust & Ghosting** | **61%–63%** of job seekers ghosted *after* interviewing; **70%** of hiring managers trust AI screening vs. only **8%** of job seekers calling it fair | Greenhouse 2026 Employer Report |
| **Qualified Competition Floor** | **39 qualified candidates per hire** globally in tech (US/CA 34, UK/IE 27, EU 31, AU 64; Engineering 24, Finance 22) | Workable Recruiting Benchmarks |

Three converging late-2026 catalysts turn this crisis into a once-in-a-decade category creation window:

1. **ATS Anti-Bot Defenses Killed Cloud Auto-Apply:** Greenhouse Real Talent (general availability February 2026, powered by IPQualityScore and CLEAR) has already screened over **10.2 million** applications and flags **25%** of submissions for datacenter IPs, disposable emails, and bot heuristics. Cloud-hosted auto-apply farms (Massive, LazyApply, AIApply) now actively *poison* a candidate's application before a recruiter ever sees it.
2. **LinkedIn's Legal Scorched-Earth Campaign Destroyed Scraping Wrappers:** On **November 3, 2025**, LinkedIn updated its User Agreement to explicitly ban third-party auto-apply bots. It forced Proxycurl (`LinkedIn v. Nubela`) to shut down in July 2025, and secured a final consent judgment, permanent injunction, and total data destruction order in `LinkedIn v. ProAPIs` (Case 5:25-cv-08393-PCP, N.D. Cal.) on **September 16, 2026**. Every competitor built on `li_at` cookie replay or Easy Apply macros is operating on borrowed time.
3. **The Category Giants Left a Massive Unclaimed Vacuum:**
   - **OpenAI Jobs Platform**, announced on September 4, 2025 for a mid-2026 release, **missed its launch window completely** and remains unshipped as of December 2026 (no beta, no waitlist, no revised date).
   - **Hiring.cafe** proved explosive organic demand for direct-ATS discovery — scaling to **2M+ MAU** on a $6.8M pre-seed with near-zero marketing spend — yet explicitly stops at search, offering zero tailoring, zero autofill, zero CRM, zero official visa registry verification, and suffering viral ghost-job leaks (such as its 4,508 fake-listings incident).
   - **US-centric copilots** (Simplify, Jobright, Teal, Huntr) ignore 75%+ of the global white-collar workforce, fail multi-country CV compliance outside US-Letter formats, and have alienated users with opaque pricing, weekly billing traps, and hallucinated AI content.

### 1.2 The Core Strategic Insight

> **In an era where 90% of employers admit falsely rejecting real candidates for looking AI-generated and 25% of applications trigger fraud flags, the winning product does not automate spam — it manufactures verifiable signal.**

**JobsAutopilot** (`jobsautopilot.co`) is the first **Global Truth-First Career OS**. Rather than selling "apply to 500 jobs while you sleep," JobsAutopilot combines:
- **Truth-Locked Provenance:** A database-enforced **Master Truth Ledger** (`truth_nodes`, `truth_evidence`) where every single resume bullet, cover letter line, and screening answer traces cryptographically to a user-confirmed fact (`assert_document_exportable(doc_id, require_compiled)` hard-blocks any unverified claim with `422 EXPORT_BLOCKED_UNVERIFIED_CLAIM` at the PostgreSQL layer).
- **Direct-ATS, Visa-Verified, Ghost-Filtered Discovery:** Zero LinkedIn scraping. Direct polling of 7 keyless ATS feeds + official government visa sponsor registries across 7 jurisdictions + a crowdsourced **Ghost-Job Risk Engine**.
- **Deterministic Multi-Country Compliance:** 8 engineered **Country Compliance Packs** (`us`, `uk`, `de_dach`, `nl_eu`, `sg_apac`, `au`, `in`, `gulf_mena`) compiled through sandboxed `RenderCV v2.8+ / Typst` into ATS-verified (`≥95% pdfplumber` recall) PDFs and `.docx` files.
- **Local Residential-IP Human-in-the-Loop (HITL) Execution:** A WXT Manifest V3 extension that fills forms in the candidate's own browser and intentionally enforces a **Mandatory Human Submit Gate** (zero `.click()` calls on Submit buttons), paired with a **Mobile-to-Desktop Apply Relay** for commuting PMETs and a **Zero-CASA Inbound Email Auto-Tracker** (`<uid_token>@track.jobsautopilot.co`).
- **Full-Lifecycle Retention & Dual-Engine Monetization:** Honest non-renewing Sprint Passes ($39/30d, $79/90d) and transparent Monthly ($29/mo) eliminate billing outrage; a **$5/mo Post-Hire Career Radar** solves structural post-hire churn; and privacy-preserving **B2B2C Cohort Packs** ($15–$25/seat) unlock institutional distribution across universities, bootcamps, and outplacement firms.

---

## 2. The Problem: Why All 4 Existing Market Quadrants Are Broken

Today's job-search tooling market fragments into four broken quadrants. Every incumbent forces job seekers into an unacceptable trade-off between **signal quality**, **geographic legality/compliance**, **execution speed**, and **honest billing**.

| Market Quadrant | Representative Players | Core Structural Failure | Why Candidates Churn or Rage-Quit |
| :--- | :--- | :--- | :--- |
| **1. Auto-Apply Spray Bots** | LazyApply, Sonara, AIApply, LoopCV, Massive | Cloud/macro volume blasting without selection or factual grounding | Datacenter IP flags (Greenhouse Real Talent 25% flag rate), LinkedIn account bans, cold-emailing CEOs, Trustpilot scores collapsing to **1.7★–2.3★**, **BBB F rating** (AIApply). |
| **2. US-Tech Copilot Silos** | Simplify, Jobright, Teal, Huntr, Careerflow | Narrowly architected for US domestic tech/CS grads using US-Letter English formats | Jobright is strictly US-only; Teal lacks native autofill; Huntr lacks discovery; non-US users get rejected for wrong CV conventions (photo, A4, CEFR, work-pass banners) and zero non-US visa verification. |
| **3. Discovery-Only Boards** | Hiring.cafe, Welcome to the Jungle (ex-Otta), Wellfound | Great search filters, zero execution workflow | Candidates still spend 30–45 minutes per role rewriting CVs, fighting Workday Shadow DOM forms, guessing visa eligibility, and manually updating spreadsheets. |
| **4. Employer-Aligned Giants** | LinkedIn Premium AI ($39.99/mo), Indeed, Naukri, Bayt | Monetize employer job-slot ads, creating a perverse incentive to keep stale/evergreen postings live | ~27% US LinkedIn ghost-job contamination; 11,000 apps/min noise floor; generic "Apply with AI" buttons that make every applicant read identically. |

### The 10 Verified Hate Triggers JobsAutopilot Permanently Eliminates

Every feature decision in JobsAutopilot maps directly to one of ten documented, high-frequency failure modes extracted from late-2026 Trustpilot reviews, Reddit threads (`r/jobs`, `r/hiringcafe`, `r/cscareerquestionsEU`, `r/SingaporeTech`), and employer telemetry:

1. **Predatory Billing & Hidden Weekly Traps:** Simplify hides pricing behind login and enforces a strict no-refund policy; Sonara converts a $2.95 trial into $23.95 every 4 weeks (~$311/yr); AIApply splits Pro ($29/mo) and Auto-Apply ($49/100 credits) behind a dual paywall; Massive charges $59/mo after a 4-day trial where apps sit queued (77% 1-star reviews). **JobsAutopilot fix:** Public pricing page, zero auto-renew on Sprint/90-Day Passes, 1-click Stripe cancellation, and a transparent 7-day Fair-Play Refund Guarantee.
2. **Hallucinated Claims & Interview Humiliation:** Candidates using black-box AI writers (including Jobright's AI Agent complaints) discover fabricated Kubernetes years, invented team sizes, or hallucinated screening answers only *during* live technical screens. **JobsAutopilot fix:** Dual-Lock Zero-Hallucination Engine + PostgreSQL `assert_document_exportable(doc_id, require_compiled)` gate ensuring **0.0%** unverified claims.
3. **ATS Fraud-Filter Blacklisting:** Cloud browser bots trigger IPQS datacenter reputation scores and bot-timing heuristics. **JobsAutopilot fix:** 100% local residential-IP execution via WXT MV3 Chrome Extension with human pacing and Mandatory Human Submit Gate.
4. **LinkedIn Suspension & Legal Contamination:** Tools that scrape `li_at` cookies or fire Easy Apply loops risk permanent LinkedIn bans and follow Proxycurl/ProAPIs into legal oblivion. **JobsAutopilot fix:** Zero LinkedIn scraping, zero Easy Apply automation; users can paste any JD URL/text or upload their own official LinkedIn PDF/CSV data export.
5. **Wasted Hours on Ghost Jobs:** Spending 40 minutes tailoring a CV for a listing that closed internally two months ago destroys morale. **JobsAutopilot fix:** Direct ATS polling (where 82% of listings actually fill) + version repost tracking + crowdsourced employer response telemetry.
6. **Visa Sponsorship Roulette:** Cross-border candidates apply to 80 roles only to receive 75 automated *"unable to provide visa sponsorship"* rejections. **JobsAutopilot fix:** Deterministic joining against official government registries across UK, US, Netherlands, Canada, Ireland, and Australia (plus honest Singapore COMPASS/FCF guidance) *and* JD exclusion-clause overrides.
7. **US-Letter Monoculture Outside America:** Applying to a German engineering lead role with an unformatted US-Letter resume lacking CEFR levels, or to a UK role with a headshot, triggers instant cultural or legal screening rejection. **JobsAutopilot fix:** 8 deterministic Country Compliance Packs enforcing exact page size, forbidden fields, date formats, spelling locales, and section order.
8. **Over-Privileged Personal Inbox Snooping:** Competitors requiring Google `gmail.readonly` OAuth force users to hand over access to banking, medical, and personal emails—while stalling startups under $500–$5,000/yr Google CASA Tier 2 security audits and 100-user caps. **JobsAutopilot fix:** Zero-CASA dedicated inbound routing alias (`<uid_token>@track.jobsautopilot.co`) on Cloudflare Email Routing & Workers ($0 infra cost, zero personal inbox exposure).
9. **Mobile Stranding for Commuting & Non-Tech Talent:** APAC and Gulf PMETs do 60%+ of their browsing on smartphones during commutes, where Chrome extensions cannot run. **JobsAutopilot fix:** Mobile-first thumb-swipe + button-parity Aim Queue triage synced via QR / 15-min PKCE magic relay directly into a 1-click Desktop Apply Session, plus mobile-native Tier 3 Email Apply and Tier 0 Copy Kit.
10. **Post-Hire Abandonment & $1,250–$5,000 Negotiation Paywalls:** Job-search SaaS suffers catastrophic natural churn once a user lands a role, while post-offer salary negotiation tools (e.g., Levels.fyi at $1,250–$5,000) price out 95% of global candidates. **JobsAutopilot fix:** Built-in Interactive Multi-Currency Offer & Negotiation Calculator included in Sprint/Pro plans, seamlessly transitioning hired users into the **$5/mo Career Radar** passive loop.

---

## 3. The Solution: JobsAutopilot — The Global Truth-First Career OS

JobsAutopilot unifies the **non-technical PMET clarity, Truth Ledger rigor, ghost-job skepticism, mobile-first empathy, and B2B2C distribution** of *Bullseye* with the **direct-ATS speed, official multi-country visa registry joins, RenderCV Typst deterministic typesetting, and local MV3 HITL autofill** of *BorderlessApply*—elevated into a cohesive Silicon Valley Career OS styled in our signature *Archival Ledger × Flight Instrument* design language (`Archival Vellum` light / `Cockpit Obsidian` dark, adaptive `Calm` ↔ `Command` density, WCAG 2.2 AA, and Day-1 Arabic RTL support).

### 3.1 The 8 Inviolable Product Principles

These eight laws resolve all future product, engineering, and design trade-offs without debate:

1. **Aim Before Fire:** Showing *"We skipped 47 low-fit or stale jobs today — here is why"* is our signature trust feature, never a limitation. Quality of targeting beats volume of output.
2. **Zero Fabricated Facts (DB-Enforced):** If a metric, employer, date, degree, or skill is not a user-confirmed node in `truth_nodes`, it cannot enter a generated resume, cover letter, or screening answer. Enforced in both LLM verification *and* PostgreSQL (`assert_document_exportable`).
3. **Human-in-the-Loop Sovereignty:** The user always reviews custom AI drafts (highlighted in Gate Amber) and clicks the final **Submit** button in their own browser. Default is surgical assist, never blind autopilot.
4. **Glass-Box Explainability:** Every A–F Fit Score, ghost-risk badge, visa confidence tag, skipped job, and tailored bullet diff includes a plain-language *"Why?"* inspection drawer with direct source citations.
5. **Employer-Respectful Conduct:** Hard per-company velocity cap (**max 3 applications / company / week**), human-paced submission, zero CAPTCHA bypass, zero CSS-honeypot tripping, and instant employer domain opt-out compliance.
6. **Adaptive Dual-Audience Ergonomics:** Default `Calm` density (grade-8 plain language, low-bandwidth mobile-first, zero HR jargon) for APAC/Gulf PMETs; instant `Cmd+.` toggle into `Command` density (Superhuman `J/K/A/S/B/W/Space` keyboard speed, `Cmd+K` palette, raw YAML/JSON inspect) for global engineers and power users.
7. **Radical Billing Honesty:** Public pricing with zero dark patterns, non-renewing Sprint and 90-Day Passes, explicit Day-25 reminders, 1-click cancellation, PPP-localized pricing, and automatic fair-play refunds.
8. **Privacy & Regulatory Compliance by Architecture:** Resumes are highly sensitive personal data. Primary storage in `ap-southeast-1` with PostgreSQL Row-Level Security (RLS), zero LLM model training contracts, EU AI Act Article 50 transparency labels, Singapore PDPC July 2026 GenAI consent specificity, India DPDP May 2027 readiness, Saudi PDPL SDAIA SCCs/TRA, and 1-click cryptographic account erasure.

### 3.2 Explicit Non-Goals (Hard Red Lines)

To protect candidate safety, company longevity, and engineering focus, JobsAutopilot **explicitly forbids**:
- **Zero LinkedIn Automation:** No `li_at` cookie harvesting, no logged-in scraping, no Easy Apply click bots.
- **Zero Singpass / MyCareersFuture (MCF) Automation:** Never automate government logins or Singpass-gated submissions (Computer Misuse Act / PDPA / ToS red line); Singapore MCF jobs use Tier 0 Copy Kit + deep link only.
- **Zero Cloud-IP Auto-Submit Farms:** No headless cloud browsers (Browserbase/Playwright) submitting applications from datacenter IPs on behalf of users.
- **Zero Credential Storage:** Never store third-party Workday, Taleo, or portal passwords on JobsAutopilot servers.
- **Zero Protected-Attribute Defaults:** Headshots, date of birth, marital status, religion, and nationality are strictly off by default across all 8 Country Packs and surfaced only as explicit user opt-ins where regional custom demands it (e.g., Gulf/DACH).
- **Zero Individual Candidate Spying in B2B2C:** Employers, universities, and outplacement buyers see **aggregate cohort metrics only**; coaches view an individual profile *only* when the candidate grants explicit, revocable consent.
- **Zero Employer-Side ATS / Recruiter Marketplace (Year 1):** JobsAutopilot is 100% candidate-aligned. Never dilute trust by selling candidate data to recruiters.

### 3.3 The End-to-End 8-Loop Career OS & Data Network-Effect Flywheel

Every user action strengthens two compounding loops: (a) the **Individual Compounding Loop** (richer verified `truth_nodes` → sharper A–F fit scores → higher interview conversion → live career radar), and (b) the **Anonymized Network Data Flywheel** (user inbound email replies → verified employer responsiveness & ghost-job telemetry → higher Aim Queue precision for every subsequent candidate on the platform).

```mermaid
flowchart LR
    L1["1. Onboard & Truth Ledger · CV Parse + 8-Q -> truth_nodes"]
    L2["2. Direct ATS + Visa + Ghost Discovery · 7 ATS + 7 Visa Regs"]
    L3["3. Aim Queue Triage · SQL + pgvector/BM25 RRF + 10-Dim Rubric"]
    L4["4. Dual-Lock Tailoring · Drafter + Verifier + RenderCV Typst"]
    L5["5. 4-Tier HITL Apply + Mobile Relay · WXT MV3 + Human Submit"]
    L6["6. Zero-CASA Auto-Track · Inbound Alias -> Status + Latency"]
    L7["7. Interview Dossier & Offer Calc · Prep + Voice + Comp Math"]
    L8["8. Post-Hire Career Radar ($49/yr or $5/mo) · Watchlist + Alumni"]

    Moat["Compounding Data Moat · Ghost Telemetry + ATS Maps + Alumni"]

    L1 --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
    L5 --> L6
    L6 --> L7
    L7 --> L8
    L8 -->|"Quarterly Fact Refresh"| L1
    L6 -->|"Anonymized Reply Signals"| Moat
    L5 -->|"Verified Non-PII ATS Maps"| Moat
    L8 -->|"Opt-In Alumni Referrals"| Moat
    Moat -->|"Sharper Ghost & Match Signals"| L2
    Moat -->|"Warm Referral Badges"| L3
```

### 3.4 First-Session "10-Minute Aha" Funnel & Anti-Hype Brand Voice Contract

Every screen and email in JobsAutopilot operates on a strict **10-minute Time-to-Value (TTV)** budget and an evidence-first editorial tone (*Archival Ledger × Flight Instrument*):

1. **Minute 0–1 (Land & Upload):** Candidate lands on a calm, jargon-free value proposition (*"Upload your CV. See which roles are real, can sponsor you, and actually fit."*), signs in with magic link / Google / passkey (`Better Auth`), and uploads a PDF/DOCX resume or LinkedIn PDF export.
2. **Minute 1–4 (Swipe/Confirm Master Truth Ledger):** Two-tier parser (`pdfplumber`/`mammoth.js` + `docling` fallback) extracts atomic career facts grouped by role. User confirms, edits, or rejects cards in under 4 minutes; only confirmed nodes become eligible for future resumes.
3. **Minute 4–7 (8-Question Adaptive Interview — Skippable):** Captures target roles, unwritten metrics, target countries, work-authorization status, salary floor, and excluded companies/keywords.
4. **Minute 7–8 (The Aha Moment — Aim Queue + "Why We Skipped N Jobs"):** Before seeing any paywall, the user sees their Top 10 Grade-A/B direct-ATS roles with verified Visa badges, Ghost-Risk badges, and a counter showing *"We skipped 47 low-fit, stale, or non-sponsoring jobs today — inspect why."*
5. **Minute 8–10 (1-Click Tailored Diff & ATS-Verified PDF):** User picks one Grade-A role, watches the 5-stage SSE tailoring pipeline stream live, inspects the side-by-side diff + provenance Fact IDs, toggles country format if cross-border, and exports a RenderCV Typst PDF for free.
6. **Natural Paywall Trigger:** Converting to a **30-Day Sprint Pass ($39)**, **90-Day Pass ($79)**, or **Pro Monthly ($29/mo)** happens only *after* the user has experienced verifiable value and clicks **"Unlock Full Queue & HITL Apply Session."**

**Banned Brand Copy (Hard Policy Across Web, Extension, SEO & Ads):** Phrases such as *"guaranteed job"*, *"guaranteed interviews"*, *"beat the ATS"*, *"fool recruiters"*, or *"apply to 1,000 jobs while you sleep"* are permanently prohibited. They are both off-brand and direct legal/ToS liabilities under EU AI Act Article 50 and Singapore PDPC consumer transparency rules.

---

## 4. Master Feature Architecture (All 15 Flagship High-Delight Capabilities)

All 15 flagship capabilities are prioritized across **P0 (Weeks 1–6 MVP)**, **P1 (Weeks 7–16 Growth)**, and **P2 (Months 5–12 Scale)**. Every feature directly reinforces the Truth-First Career OS architecture and neutralizes a specific incumbent weakness.

### 4.1 Priority & Lifecycle Matrix

| # | Flagship Capability | Phase | Core Tables / Artifacts | Competitive Moat vs. Incumbents |
| :-: | :--- | :-: | :--- | :--- |
| **F01** | **Master Truth Ledger + 8-Question Adaptive Interview** | **P0** | `truth_nodes`, `truth_evidence`, `assert_document_exportable()` | Only platform with DB-enforced provenance locking (`0.0%` hallucinations vs. black-box writers). |
| **F02** | **Direct ATS + Hiring.cafe-Grade Discovery + Negative Keywords** | **P0** | `jobs`, `tracked_employers`, 7 keyless ATS pollers | Beats LinkedIn/Indeed noise with 82% fill-rate direct ATS boards + strict negative keyword & company blocking. |
| **F03** | **Crowdsourced Ghost-Job Risk Engine** | **P0 / P1** | `job_versions`, `ghost_signals`, anonymized reply telemetry | Combines version-repost heuristics (P0) with real user email-reply velocity (P1) — Hiring.cafe & Simplify lack both. |
| **F04** | **Official Visa Sponsor Engine (7 Jurisdictions)** | **P0** | `sponsor_registry`, `employer_aliases` (`pg_trgm` + KvK) | Jobright covers US H-1B only; we cover UK, US, NL, CA, IE, AU + honest SG COMPASS/FCF guidance + JD override. |
| **F05** | **Aim Queue + "Why We Skipped N Jobs" Drawer** | **P0** | `job_scores` (3-stage SQL → Hybrid RRF → 10-Dim A–F Rubric) | Transparent deterministic grading + explicit skip accounting turns restraint into an instant aha moment. |
| **F06** | **Dual-Lock Zero-Hallucination Tailoring + RenderCV Typst + 8 Country Packs** | **P0** | `tailored_documents`, `resume_claims`, `packages/country-packs/*` | Offline `--network=none` Typst PDFs (`≥95% pdfplumber` recall) + `dolanmiu/docx` + deterministic regional rulesets. |
| **F07** | **4-Tier HITL Apply Engine (T0–T3) + Mobile Swipe-to-Desktop Relay** | **P0 / P1** | WXT MV3 extension, `applications`, `application_events` | Residential-IP safety + Workday Shadow DOM mastery + solves mobile stranding via QR/15-min PKCE desktop relay. |
| **F08** | **Zero-CASA Inbound Email Auto-Tracking Kanban** | **P0** | Cloudflare Email Routing `<uid_token>@track.jobsautopilot.co` | Day-1 zero-OAuth status tracking ($0 cost, zero personal inbox exposure, bypasses Google CASA Tier 2 bottleneck). |
| **F09** | **Insider Connections / Warm Referral Finder** | **P1** | User LinkedIn Connections CSV upload + opt-in alumni graph | Delivers Jobright's highest-loved referral feature legally with zero scraping, extended globally across APAC/EU/US. |
| **F10** | **LinkedIn 14-Section Profile Audit** | **P0 / P1** | LinkedIn PDF export parser + deterministic 14-point rubric | Matches Careerflow's #1 top-of-funnel growth magnet with grounded Truth Ledger rewrites & zero scraping risk. |
| **F11** | **Grounded Cover Letter & Cold DM Studio** | **P1** | `tailored_documents (kind='cover_note'|'dm')` | Crisp ≤150-word notes and recruiter/hiring-manager outreach strictly cited from `truth_nodes` — kills flowery AI slop. |
| **F12** | **1-Click Interview Prep Dossier + Phase 2 Voice Mock Interviews** | **P1 / P2** | `applications.interview_dossier_md`, `livekit/agents` (P2) | Grounded in the *exact* tailored CV submitted + JD gap probes + STAR stories; Phase 2 live voice beats text-only Orion. |
| **F13** | **Interactive Multi-Currency Offer & Negotiation Calculator** | **P1** | Country tax/PPP tables + equity/bonus/relocation normalizer | Democratizes Levels.fyi ($1,250–$5,000 coaching) into a free/included multi-currency total-comp & counter-offer studio. |
| **F14** | **Skill-Gap Diagnostics & Actionable Roadmaps** | **P1** | `O*NET` v31.x + `ESCO` taxonomy matcher across Aim Queue | Aggregates missing must-have skills across target roles into concrete 30/60/90-day portfolio/certification plans. |
| **F15** | **Post-Hire Career Radar ($5/mo)** | **P2** | Dream-company ATS watchlists + quarterly ledger check-in | Transforms 1-time job-search churn into multi-year LTV, referral density, and seamless re-activation on next switch. |

---

### 4.2 Detailed Feature Specifications, User Stories & Acceptance Criteria

#### F01 — Master Truth Ledger & 8-Question Adaptive Interview (P0)
- **User Story:** *As a job seeker uploading my messy PDF/DOCX resume, I want JobsAutopilot to break my history into atomic, verifiable facts and interview me for 5 minutes to surface unwritten achievements, visa rules, and dealbreakers so the AI can never lie on my behalf.*
- **Capabilities:**
  - Two-tier permissive resume ingestion (`unjs/unpdf` + `jsvine/pdfplumber` + `mwilliamson/mammoth.js`; automatic escalation to `docling-project/docling` for complex two-column or scanned layouts).
  - Extracts atomic rows into `truth_nodes` (`employment`, `achievement`, `skill`, `education`, `certification`, `project`, `language`, `work_authorization`, `preference`) with `status` (`extracted` → `confirmed` | `edited` | `rejected`) and optional `truth_evidence` attachments.
  - **8-Question Adaptive Interview** (skippable, resumable, localizable, voice-or-text): (1) Target next role in plain words, (2) Energizers vs. drains from last role, (3) Proudest quantified outcome missing from CV, (4) Transferable strengths absent from CV, (5) Non-negotiables & hard dealbreakers, (6) Work authorization per target country, (7) Minimum vs. target compensation & currency, (8) Start timeline & weekly search hours.
  - **Gap-Harvesting Loop:** When tailoring encounters an uncovered JD skill, the UI asks a single friendly yes/no + concrete example question (*"Have you used Terraform in production?"*) and saves verified answers as new `truth_nodes`.
- **Acceptance Criteria:**
  - ≥90% structured extraction accuracy across a 25-resume golden corpus (including 2-column, Indian long-form, and Gulf formats).
  - First-time user completes upload + swipe/checklist fact confirmation in **<5 minutes**.
  - PostgreSQL `SECURITY DEFINER` function `assert_document_exportable(doc_id, require_compiled)` enforces tenant ownership and raises `EXPORT_BLOCKED_UNVERIFIED_CLAIM` (HTTP `422`) if any claim in `resume_claims` lacks `verified = true` or cites a non-`confirmed`/`edited` node.

#### F02 — Direct ATS + Hiring.cafe-Grade Discovery + Negative Keywords (P0)
- **User Story:** *As a candidate tired of stale LinkedIn reposts and irrelevant listings, I want fresh roles pulled directly from employer career pages with granular filters and hard negative-keyword exclusions so every role I see is real and relevant.*
- **Capabilities:**
  - **7 Tier-1 Keyless Direct ATS Pollers** (6-hour refresh SLO, ETag/If-Modified-Since polite crawling, 24h closed-job reaping): Greenhouse, Lever (US + EU hosts), Ashby (`?includeCompensation=true`), SmartRecruiters, Personio (DACH XML), Recruitee (NL/EU), and Workable.
  - Employer directory seeded legally via `elliottdehn/open-jobs` (CC0-1.0), `kalil0321/ats-scrapers` (MIT), `Riley-Dorrington/job-board-aggregator` (MIT), and `poteto/hiring-without-whiteboards` (MIT) — targeting 3,000–5,000+ initial employers and scaling to 25,000+.
  - Secondary optional regional supplementation via pinned `speedyapply/JobSpy` (MIT, strictly non-LinkedIn regional boards such as SEEK/JobStreet/Naukri/Indeed) plus user manual **Paste URL / Paste JD Text** import (handles any external portal including LinkedIn or MCF with zero unauthorized crawling).
  - **Power Filters & Negative Keywords:** Hard-exclude keywords in title or JD (e.g., `-intern`, `-clearance`, `-sales`, `-staff`), block current/past employers, exclude staffing agencies/commission-only roles, filter by work mode, salary disclosure, team size, and tech stack.
- **Acceptance Criteria:**
  - SHA-256 canonical deduplication (`company | normalized_title | city_or_remote`) prioritizes direct ATS apply URL over aggregator links.
  - Closed postings removed from active Aim Queues within 24–48 hours of vanishing from two consecutive ATS polls.
  - Zero unauthorized LinkedIn or Singpass requests anywhere in the ingestion codebase.

#### F03 — Crowdsourced Ghost-Job Risk Engine (P0 Heuristics / P1 Telemetry)
- **User Story:** *As a job seeker with limited time, I want a clear, evidence-backed warning before I spend 20 minutes applying to a stale, perpetually reposted, or unresponsive listing.*
- **Capabilities:**
  - **P0 Multi-Signal Risk Score (`Low` / `Medium` / `High`):** Tracks (1) age since `first_seen_at` (>30/45/60 days), (2) silent reposts detected via `job_versions` canonical diffs, (3) cross-source mismatch (live on aggregator, missing from company's direct ATS), (4) evergreen phrasing classifier (*"talent pipeline"*, *"always looking"*, *"future openings"*), (5) vague JD rubric (no team/scope/location), offset by positive freshness signals (disclosed salary, specific team name, recent direct-ATS creation).
  - **P1 Crowdsourced Reply Telemetry:** Aggregates anonymized confirmation/interview/rejection/silence latency from users' Zero-CASA inbound email tracker (`ghost_signals`) under strict **k-anonymity (`n >= 15` distinct opted-in applicants)**. Only once an employer/requisition meets this threshold over a rolling 30-day window with a 0% human-response rate does risk elevate automatically.
  - **Defamation Guardrail:** Presented strictly as a *private probabilistic risk estimate with observable signals* to the individual logged-in candidate — never as a public "Company X posts fake jobs" blacklist.
- **Acceptance Criteria:**
  - Every job card displays its Ghost Risk badge plus expandable evidence bullets (e.g., *"Reposted 3 times in 74 days; absent from company Greenhouse board"*).
  - High-risk ghost jobs incur a deterministic **−10 to −20 point penalty** in Aim Queue scoring and default-collapse unless overridden.

#### F04 — Official Visa Sponsor Engine (7 Jurisdictions + SG COMPASS/FCF) (P0)
- **User Story:** *As an international candidate targeting roles across the UK, EU, US, Canada, Australia, Ireland, or Singapore, I want verified government sponsor license proof — plus checks for JD-level sponsorship exclusions — so I only apply where I can legally be hired.*
- **Capabilities:**
  - Scheduled ETL indexing 6 official public registries plus Singapore statutory guidance:
    1. **United Kingdom:** Home Office Register of Licensed Sponsors CSV (updated every working day, ~125k–128k+ rows; Skilled Worker, GBM, Scale-up routes).
    2. **United States:** USCIS H-1B Employer Data Hub CSV (FY2009–FY2026 Q4) + DOL OFLC LCA Performance Data XLSX (quarterly; FY2026 baseline: 528,368 LCAs received, 553,859 determinations, 517,856 certified, 1,007,888 positions requested).
    3. **Netherlands:** IND Public Register of Recognised Sponsors (monthly HTML/PDF + immediate revocations, ~13k–13.7k orgs with deterministic 8-digit **KvK** join key).
    4. **Canada:** ESDC Positive LMIA Employer List (quarterly CSV/XLSX + native CKAN API, ~7k–8k records/qtr, ~26k distinct employers / >130k positions rolling 4 quarters, NOC 2021 TEER & GTS).
    5. **Ireland:** DETE Employment Permits Issued to Companies XLSX (monthly cumulative YTD; 2025 full year 31,000+ permits across 8,300+ unique companies).
    6. **Australia:** Interim Home Affairs FOI datasets (~33k active Standard Business Sponsors `FA 25/05/01968` + Accredited `FA 25/01/01229`) paired with the **ABF Register of Sanctioned Sponsors** as a negative candidate-protection shield, while monitoring the live rollout of *Migration Amendment (Combatting Migrant Exploitation) Act 2026* **Section 140GD** (commenced Oct 8, 2026; public portal pending live release as of Dec 2026).
    7. **Singapore:** Explicit **COMPASS / Fair Consideration Framework (FCF) Educational Guidance** — transparently informs candidates that Singapore has **no public EP sponsor register** (any ACRA-registered firm may sponsor via CorpPass + COMPASS scoring; firms ≥10 staff must advertise ≥14 days on MCF unless fixed monthly salary ≥S$22,500) and displays salary-threshold eligibility indicators rather than fake "sponsor badges."
  - **Entity Resolution:** Strips legal suffixes (`Ltd`, `B.V.`, `GmbH`, `Pte Ltd`, `Inc`), joins via PostgreSQL `pg_trgm` (threshold ≥0.82 scoped by country) + KvK/UEN keys + curated `employer_aliases` mapping top 2,500+ global brand domains to local legal subsidiaries.
  - **JD Exclusion Override:** Even for a verified licensed sponsor, NLP detects *"no visa sponsorship available for this role"* and downgrades the badge to `Licensed Sponsor — Role Excludes Sponsorship`.
- **Acceptance Criteria:**
  - ≥92% entity-resolution precision across a 100-employer cross-border audit set.
  - 100% accuracy in flagging explicit JD "no sponsorship" overrides and Australian ABF sanctioned sponsors.

#### F05 — Aim Queue & "Why We Skipped N Jobs" Drawer (P0)
- **User Story:** *As an overwhelmed job seeker, I want to open one focused daily queue of my top 10–25 high-probability A/B roles — and inspect exactly why 40+ other roles were skipped — so I spend my energy only on winnable interviews.*
- **Capabilities:**
  - **3-Stage Deterministic Match Funnel:**
    - *Stage 1 — SQL Hard Filters (<5ms):* Active status, freshness window, target countries, blocked companies/keywords, hard work-auth exclusions, salary floor (>15% below floor excluded when disclosed).
    - *Stage 2 — Hybrid Vector + Lexical Retrieval (<25ms):* PostgreSQL `pgvector` HNSW cosine similarity + `timescale/pg_textsearch` BM25 Reciprocal Rank Fusion (RRF) yielding Top-60 candidates per user per day.
    - *Stage 3 — Deterministic 10-Dimension A–F Fit Rubric + Ghost Penalty (`$0.0000` LLM cost, ADR-12):* Computes a reproducible 0–100 score in pure deterministic code over cached `jd_struct` + `pgvector` across exactly 10 weighted dimensions (`[20, 15, 15, 10, 10, 8, 7, 5, 5, 5]`, totaling 100 points): (1) Must-Have Skill Coverage **20**, (2) Role Scope, Title Similarity & Seniority **15**, (3) Visa / Sponsorship Feasibility **15**, (4) Domain / Industry Relevance **10**, (5) Location & Work-Mode Fit **10**, (6) Quantified Evidence / Impact Transferability **8**, (7) Compensation Alignment **7**, (8) Adjacent Stack / Nice-to-Have Skills **5**, (9) Freshness / Early-Applicant Advantage **5**, and (10) Language / CEFR & Dealbreaker Alignment **5** — minus a deterministic **0 to −20 Ghost-Risk Penalty**.
  - **Grades:** `A` (≥85), `B` (70–84), `C` (55–69, collapsed), `D/F` (<55, auto-routed to **"Why We Skipped N Jobs"** drawer with counts by reason: e.g., *19 High Ghost Risk, 14 No Sponsorship, 9 Below Salary Floor, 5 Excluded Keyword*).
  - **Actionable Lever Line:** Every card shows top 3 fit reasons, top 3 gaps, and the single highest-impact action (*"Confirm AWS CDK experience to raise this role from C [67] to B [79]"*).
- **Acceptance Criteria:**
  - New user reaches their first ≥10 scored jobs + "Why We Skipped N Jobs" drawer in **<10 minutes** from landing.
  - 100% deterministic score reproducibility for a given `(user_id, job_id, model_version)` tuple.

#### F06 — Dual-Lock Zero-Hallucination Tailoring + RenderCV Typst + 8 Country Packs (P0)
- **User Story:** *As a candidate applying across multiple countries, I want a tailored, ATS-clean CV generated in seconds that conforms to local hiring norms, highlights my real achievements for that specific JD, and shows me a line-by-line diff proving nothing was invented.*
- **Capabilities:**
  - **5-Stage SSE Live Tailoring Pipeline** (streamed visibly in UI: *Analyzing JD → Selecting Verified Facts → Drafting → Dual-Lock Fact Audit → Compiling Typst PDF & ATS Check*):
    1. **Drafter LLM** (`AI_MODEL_FRONTIER_PRIMARY`, default `claude-sonnet-4-5-20250929` / `gpt-4.1`) generates structured RenderCV YAML strictly from retrieved `confirmed`/`edited` `truth_nodes`, emitting a mandatory `provenance_map` (`bullet_id → [truth_node_id]`).
    2. **Country Ruleset Linter** applies deterministic JSON compliance rules from `packages/country-packs/{us,uk,de_dach,nl_eu,sg_apac,au,in,gulf_mena}/` (page size Letter vs. A4, page cap, date format, `en-US`/`en-GB`/`en-AU`/`de-DE`/`ar` locale, CEFR language tags, work-auth banner, stripping forbidden fields like photo/DOB/marital status unless explicitly opted in).
    3. **Deterministic Entity/Number/Date Verifier** checks in pure Python that every number, metric, employer, date range, and technical tool in every bullet exists in its cited `truth_nodes`.
    4. **Independent Fresh-Context Reviewer LLM** (`AI_MODEL_VERIFIER_PRIMARY`, distinct model family from Drafter) audits semantic faithfulness against raw `truth_nodes`, rejecting subtle inflations (e.g., turning *"contributed to migration"* into *"architected company-wide migration"*). Max 2 bounded repair loops; unrepairable bullets are dropped cleanly and converted into Gap Questions.
    5. **Sandboxed RenderCV v2.8+ / Typst (`--network=none`) + `dolanmiu/docx` Compiler** renders pixel-crisp PDF and editable `.docx`, followed by `pdfplumber` ATS text-layer verification (`≥95%` token recall) and automatic 15% compaction if content overflows onto an orphan final page.
  - **Side-by-Side Diff & 8-Jurisdiction Country Switcher Studio:** Toggle a resume from `us` (1-page Letter, no photo) to `de_dach` (2-page A4 *Lebenslauf*, `MM/YYYY`, CEFR levels) or `sg_apac` (2-page A4, work-pass & notice-period banner) and re-compile in **<2 seconds**. Inline edits that introduce new claims prompt *"Add this as a confirmed fact to your Truth Ledger?"*
- **Acceptance Criteria:**
  - **0.0%** hallucination rate across a 50-JD × 5-profile adversarial fabrication test suite (CI hard-fail gate).
  - **≥95.0%** `pdfplumber` ATS token recall, **0.0%** orphan page overflows, **100%** Country Compliance Linter pass rate, and **p95 < 25s** end-to-end tailoring latency.

#### F07 — 4-Tier HITL Apply Engine (T0–T3) + Mobile Swipe-to-Desktop Relay (P0 / P1)
- **User Story:** *As a job seeker who browses roles on my phone during my commute and applies on my laptop at night, I want painless form-filling across Greenhouse, Lever, Ashby, Workday, and regional portals — without ever losing control of what gets submitted.*
- **Capabilities:**
  - **Tier 0 — Guided Copy Kit (P0):** Structured side-by-side copy panel (tailored PDF/DOCX download, pre-verified answers, 1-click copy buttons, deep link) for Singpass/MCF, government portals, and unsupported corporate forms. Works natively on mobile and desktop.
  - **Tier 1 — Deterministic WXT MV3 Adapters (P0):** Dedicated, Playwright-tested adapters for **Greenhouse** (including `#grnhse_iframe`), **Lever**, **Ashby**, **Workday** (multi-step wizard + Shadow DOM traversal + `data-automation-id`), **SmartRecruiters**, **Recruitee**, and **Personio**. Uses native property value setters for React/Vue/Angular SPA state sync, injects tailored PDFs directly via `DataTransfer` API, and strictly filters hidden CSS-honeypot inputs (`opacity:0`, `display:none`, off-screen).
  - **Tier 2 — Smart ARIA Autofill (P0/P1):** Accessibility-tree + `autocomplete`/ARIA label heuristic filler for unfamiliar portals, caching verified non-PII domain selectors. Strictly fill-only.
  - **Tier 3 — Guided Email Apply (P1):** For SMEs/Gulf/APAC roles that accept applications by email, generates a grounded cover note + attaches the tailored PDF for 1-click send from the user's mobile or desktop mail client.
  - **Custom Screening Question Copilot:** Drafts grounded answers to open-ended ATS questions from `truth_nodes` + JD, outlined with a `2px` Gate Amber draft ring (`Review AI Draft`) so the user inspects every custom answer. Legal attestations (work auth, visa, EEO, criminal/clearance) are **never** auto-answered silently.
  - **Mandatory Human Submit Gate (Hard Invariant):** The extension codebase contains **zero `.click()` calls** on final Submit buttons. Floating Shadow DOM HUD (`adoptedStyleSheets`, `:host` reset) displays checklist: `Tailored PDF Attached ✓ · Required Fields ✓ · 2 Amber Drafts Reviewed → Click Submit`.
  - **Mobile Swipe-to-Desktop Relay (P0):** Users triage Aim Queue on mobile (thumb swipe *or* explicit button parity for WCAG 2.2 AA accessibility) → approved roles sync instantly via QR scan or 15-minute PKCE magic link into a sequential Desktop Apply Session.
- **Acceptance Criteria:**
  - Median autofill time **<15 seconds** across Tier-1 ATS fixtures with **≥95%** required field fill accuracy and **100%** file-attachment reliability.
  - Zero `.click()` submit calls verified via static AST lint in CI; zero honeypot field mutations; remote PostHog kill-switch disables any broken adapter within 60 seconds.

#### F08 — Zero-CASA Inbound Email Auto-Tracking Kanban (P0)
- **User Story:** *As an applicant managing 30 active applications, I want my Kanban board to update automatically when confirmations, assessments, rejections, or interview invites arrive — without handing over read access to my entire personal Gmail account.*
- **Capabilities:**
  - Provisions every user a unique cryptographic forwarding alias (`<uid_token>@track.jobsautopilot.co`) backed by **Cloudflare Email Routing & Workers ($0 infra)** — bypassing Google's CASA Tier 2 audit ($500–$5,000/yr + 100-user cap) and completely isolating personal email.
  - 60-second setup wizard provides a copy-paste Gmail/Outlook auto-forward filter matching ATS sender domains (`greenhouse.io`, `lever.co`, `ashbyhq.com`, `myworkday.com`, `smartrecruiters.com`, `icims.com`, `personio.de`).
  - Lightweight classifier maps incoming mail to application states (`Applied → Confirmation → Assessment → Interview → Offer | Rejected`), logs reply timestamps, triggers Day-7/Day-14 polite follow-up reminders, and feeds anonymized latency metrics into the Ghost-Job Risk Engine.
  - Optional full Gmail/Outlook OAuth remains a strictly opt-in Phase 2 power-user upgrade once scale justifies CASA investment.
- **Acceptance Criteria:**
  - **≥93%** classification accuracy across confirmation, OA/assessment, interview invite, and rejection emails; **zero** non-job email bodies stored in PostgreSQL.

#### F09 — Insider Connections / Warm Referral Finder (P1)
- **User Story:** *As a candidate aiming for a top-choice role, I want to instantly see whether any past colleague, university alumnus, or opt-in community peer works at that company so I can request a warm referral instead of entering the cold pile.*
- **Capabilities:**
  - **100% Scraping-Free Architecture:** Users optionally upload their own official **LinkedIn Connections CSV export** (permitted under user data portability) and confirm their university/past-employer graph from `truth_nodes`.
  - Cross-references every job in the Aim Queue against (1) the user's private uploaded connections graph and (2) JobsAutopilot's opt-in **Career Radar Alumni Network** (hired users who toggle *"Open to referring verified Truth-Ledger candidates at my company"* to earn employer referral bonuses).
  - Surfaces an **"Insider Match"** badge on Aim Queue cards plus 1-click grounded referral-request outreach drafts.
- **Acceptance Criteria:**
  - Zero third-party profile scraping; matches past-employer and uploaded-CSV contacts in <100ms per queue refresh; opt-in alumni contacts never expose email/identity until the insider accepts an anonymized match preview.

#### F10 — LinkedIn 14-Section Profile Audit (P0 Free Lead Magnet / P1 Integrated)
- **User Story:** *As a job seeker whose profile gets zero recruiter inbound, I want an actionable audit of my LinkedIn headline, About section, experience bullets, and skills backed by my verified Truth Ledger.*
- **Capabilities:**
  - User uploads their standard **LinkedIn "Save to PDF"** export (or pastes profile text) — zero browser scraping or account risk.
  - Deterministic + LLM rubric scores all **14 profile dimensions** (Headline keyword density, About hook & value prop, Experience metric ratio, Current-role alignment, Skills taxonomy coverage against O*NET/ESCO, Featured proof, Education completeness, Certifications, Languages/CEFR, Custom URL/location hygiene, Readability, ATS/Recruiter searchability, Career-gap clarity, and Cross-border work-auth clarity).
  - Generates copy-ready rewrites strictly grounded in `truth_nodes`.
- **Acceptance Criteria:**
  - Available publicly as a zero-signup viral lead magnet (scoring preview free; full grounded rewrites unlock upon creating a free Aim account).
  - Delivers structured audit report in **<15 seconds** with zero invented claims.

#### F11 — Grounded Cover Letter & Cold DM Studio (P1)
- **User Story:** *As a candidate applying to high-conviction roles, I want a crisp, human-sounding ≤150-word cover note or hiring-manager DM that references my real work and the company's exact problem — without sounding like ChatGPT.*
- **Capabilities:**
  - Off by default (respecting recruiter time unless required or high-signal).
  - Generates three formats grounded exclusively in cited `truth_nodes` + JD pain points: (1) Concise Cover Note (≤150 words), (2) Hiring Manager Cold Email / InMail Draft (≤90 words), and (3) Day-7 Post-Apply Follow-Up Note.
  - Anti-cliché linter bans generic AI filler (*"delighted to apply"*, *"passionate self-starter"*, *"synergy"*, *"tapestry"*, *"leverage my dynamic background"*).
- **Acceptance Criteria:**
  - Every factual claim in generated notes traces to `truth_nodes`; ≥85% of notes pass anti-cliché linter on first generation without manual rewriting.

#### F12 — 1-Click Interview Prep Dossier & Phase 2 Live Voice Mock Interviews (P1 / P2)
- **User Story:** *As a candidate who just got an interview invite, I want an instant prep brief tailored to the exact CV version I submitted — plus realistic voice mock interviews — so I walk in calm, crisp, and ready.*
- **Capabilities:**
  - **P1 — 1-Click Interview Prep Dossier:** Auto-triggered when a Kanban card hits `INTERVIEW` (or on-demand). Combines (a) the exact immutable tailored PDF submitted, (b) JD core requirements and unaddressed gaps, (c) likely technical/role-specific questions probing those exact gaps, (d) pre-structured **STAR stories** pulled directly from `truth_nodes`, and (e) 5 sharp questions to ask the interviewer.
  - **P2 — Real-Time Voice Mock Interviews (`livekit/agents`, Apache-2.0):** Low-latency conversational voice simulator conducting 15-minute recruiter screens, behavioral rounds, and structured technical/case drills calibrated to the target country's interview style (e.g., US STAR depth, German directness, Singapore competency panels), outputting a timestamped scorecard and filler/pacing feedback.
- **Acceptance Criteria:**
  - P1 Dossier generates in <12 seconds and binds immutably to `applications.document_id`.
  - P2 LiveKit voice sessions maintain <600ms turn-taking latency and cost <$0.35 per 15-minute mock session.

#### F13 — Interactive Multi-Currency Offer & Negotiation Calculator (P1)
- **User Story:** *As a candidate comparing a S$145k Singapore offer against a €95k Amsterdam offer (with 30% ruling) or a $165k US offer with RSUs, I want an honest apples-to-apples net take-home comparison and grounded negotiation scripts without paying $2,500 for a coach.*
- **Capabilities:**
  - Normalizes base salary, signing bonus, performance bonus, equity/RSU vesting schedules (with conservative/base/upside valuation scenarios), relocation packages, housing/transport allowances (critical in Gulf/SG), and statutory deductions/tax brackets across our 8 country packs into monthly purchasing-power-adjusted net take-home.
  - Benchmarks offered band against direct-ATS disclosed salary ranges (e.g., Ashby `compensation.summaryComponents[]`, US state pay-transparency disclosures, SG MCF ranges).
  - Generates calm, evidence-backed counter-offer email scripts anchored in the candidate's verified `truth_nodes` impact metrics and competing market benchmarks.
- **Acceptance Criteria:**
  - Supports instant side-by-side comparison of up to 3 offers across any combination of 8 country currencies (`USD`, `GBP`, `EUR`, `SGD`, `AUD`, `INR`, `AED`, `SAR`) with clear effective-tax & PPP disclaimers.

#### F14 — Skill-Gap Diagnostics & Actionable Roadmaps (P1)
- **User Story:** *As a career switcher or mid-career PMET getting B/C grades on my dream roles, I want to know the exact 2–3 skills blocking me across 50 real job descriptions and a concrete 30-day plan to close them.*
- **Capabilities:**
  - Aggregates missing `must_have_skills` across the user's top 30–50 target roles normalized against **O*NET v31.x** (CC-BY 4.0) and **ESCO** (EU Open Data, 13,890+ skills).
  - Quantifies ROI per skill: *"Adding verified experience in [SQL Window Functions] unlocks +14 additional Grade-A/B roles in your target Singapore Operations Manager search (+28% addressable queue)."*
  - Outputs a structured 30/60/90-day action plan (free/official certifications, concrete weekend portfolio proof projects, and suggested Truth Ledger evidence uploads).
- **Acceptance Criteria:**
  - Computes aggregate gap report deterministically from user's `job_scores` table with zero fabricated market stats; updates dynamically whenever the user confirms a new skill or project in `truth_nodes`.

#### F15 — Post-Hire Career Radar ($5/mo) (P2)
- **User Story:** *Now that I have landed my new job, I want to stop paying $29/mo without losing my verified Truth Ledger, while quietly monitoring dream companies and keeping my achievements updated so I never start from scratch again.*
- **Capabilities:**
  - 1-click **"I Got Hired!"** celebration transition downgrades active subscribers cleanly to **$49/yr annual default (or $5/mo monthly)** Career Radar (zero friction, zero guilt; annual default mitigates 6%–8%/mo passive monthly churn and Stripe small-ticket fee drag).
  - Includes: (1) Always-on watchlist of up to 15 dream employers (instant alert when a Grade-A direct-ATS match opens), (2) Quarterly 3-minute **"Brag-Doc Check-In"** prompt that appends new wins and metrics directly into `truth_nodes` while fresh, (3) Semi-annual market compensation drift digest, (4) 3 tailored CVs/month for opportunistic conversations, and (5) Opt-in **Alumni Referrer** toggle allowing verified peers to request referrals at the user's new company.
- **Acceptance Criteria:**
  - Retains **≥25% of hired paid users** onto the $5/mo Radar tier within 30 days of marking an application `OFFER / HIRED`, raising 24-month cohort LTV by 35%–50% and powering organic word-of-mouth referrals.

---

## 5. Dual-Audience Personas, Segments & Jobs-to-Be-Done

JobsAutopilot intentionally bridges two high-intent markets that competitors wrongly treat as mutually exclusive. Our **Adaptive Density UI** (`Calm` ↔ `Command`) and **Country Pack architecture** serve both audiences cleanly on a single codebase:

| Segment | Persona Archetype | Geography & Device Mix | Core Pain & Buying Trigger | Willingness to Pay & Channel |
| :--- | :--- | :--- | :--- | :--- |
| **P1: Cross-Border Tech, Cloud, Data & AI Professionals** *(Primary Wedge 1A)* | *Arjun, 31* — Senior Platform/AI Engineer in Bengaluru or Singapore targeting EU (Amsterdam/Berlin), UK, US, or top local remote roles | Global (IN/SG/EU/UK/US); 75% Desktop / 25% Mobile (`Command` mode power user) | Wastes 15 hrs/wk applying to non-sponsoring employers, reformatting CVs between US-Letter/UK/DACH, and fighting Workday forms. Refuses to risk reputation with hallucinating spray bots. | **High:** $39 Sprint Pass, $79 90-Day Pass, or $29/mo Pro → $5/mo Radar. Acquired via Free Visa Checker, `r/cscareerquestionsEU`, `r/IWantOut`, `r/hiringcafe`, HN, Blind. |
| **P2: Mid-Career APAC & Gulf PMETs / Career Switchers** *(Primary Wedge 1B → 2/3)* | *Mei Ling, 38* — Laid-off Operations / Finance / HR Manager in Singapore (or *Tariq, 35* in Dubai) applying to 20–40 roles/month | Singapore, SEA, India metros, UAE/KSA; **60%+ Mobile browsing** + evening Laptop (`Calm` mode default) | Overwhelmed by ghost listings and silence; unsure how to translate achievements for career pivots without lying; intimidated by complex tools and suspicious of recurring USD subscriptions. | **Medium-High:** $39 one-time Sprint Pass (or employer-sponsored outplacement seat); local PayNow/UPI/card pricing. Acquired via Ghost Checker, LinkedIn Audit, B2B2C outplacement & diaspora communities. |
| **P3: International Fresh Graduates & MSc Cohorts** *(Primary B2B2C Channel)* | *Priya, 23* — International MSc Data/Business grad in UK, NL, AU, CA, or SG on a ticking post-study visa clock (PSW / Zoekjaar / PGWP) | UK, NL, DE, AU, CA, SG universities; 50% Mobile / 50% Desktop | Extreme visa deadline urgency (6–24 months to secure licensed sponsor); generic academic CV fails ATS; low individual cash reserves. | **Individual:** Free Aim / subsidized Pass. **Institutional Buyer (University Career Office):** **$15–$25/seat** annual cohort packs ($5k–$25k/yr contracts). |
| **P4: Institutional B2B2C Buyers** *(Retention & Zero-CAC Engine)* | Career Center Directors, Bootcamp Placement Leads, Outplacement Firms, HR Layoff Sponsors | SG first (founder proximity) → UK/EU MSc programs → IN/Gulf bootcamps | Judged strictly on 90-day placement rates and employer brand reputation; coaches cannot manually tailor 40 CVs per student/client. | **$15–$25/seat** volume packs + Coach Mode (**candidate-initiated "Submit to Coach Review Queue"** + opt-in placement outcome surveys + consent-gated coach seats for `< 5` executive cohorts) + **strict aggregate-only placement analytics** (`k >= 5` cohorts). |

### The 5 Universal Jobs-to-Be-Done (JTBD)

1. **Eliminate Wasted Effort:** *"Tell me which 10 openings are real, can legally sponsor/hire me, and actually match my profile — and hide the 50 ghost or dead-end listings."*
2. **Tailor Without Lying:** *"Reframe my real achievements to fit this exact job and country format without inventing a single claim I couldn't defend in an interview."*
3. **Remove Form-Filling Drudgery Safely:** *"Handle the repetitive Workday/Greenhouse fields and PDF uploads in my own browser, flag the tricky questions for my eyes, and let me click Submit."*
4. **Keep Signal Across the Entire Funnel:** *"Track my replies without reading my personal email, help me find warm referrals, prepare me for interviews, and compare my offers fairly."*
5. **Stay Quietly Market-Ready After Hire:** *"Drop my cost to $5/mo once I land a job so my career ledger stays fresh and I never miss a dream role."*

---

## 6. Global Wedge, Country Packs & Market Sequencing

Rather than choosing blindly between "global tech" and "regional APAC/Gulf," JobsAutopilot executes a **Dual-Track Country-Pack Expansion Strategy**. Every locale-specific rule—CV layout, paper size, forbidden attributes, work-authorization taxonomy, legal consent copy, salary normalization, currency/payment adapter, and discovery connectors—lives cleanly inside `packages/country-packs/{pack}/` with zero core codebase forks.

### 6.1 The 8 Deterministic Country Compliance Packs

| Pack ID | Markets | Paper & Length | Protected Attributes (Default Policy) | Visa / Work-Auth Engine | Signature Local Rules & Payments |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`us`** | United States | US Letter (`8.5×11"`), 1p (<10y) / 2p | **STRICT FORBID:** Photo, DOB, age, marital status | USCIS H-1B Hub + DOL OFLC LCA (553,859 FY26 dets) | `en-US`, `MMM YYYY`, quantified impact bullets, no "References". Stripe USD. |
| **`uk`** | United Kingdom & Ireland | A4, 2 pages | **STRICT FORBID:** Photo, DOB, marital status | UK Home Office Daily CSV (~126k+) + IE DETE XLSX (8.3k+) | `en-GB`, Right-to-Work / Skilled Worker route badge, concise personal profile. Stripe GBP/EUR. |
| **`de_dach`** | Germany, Austria, Switzerland | A4, 2p (max 3 senior) | Photo & citizenship strictly **opt-in** (declining in tech); forbid religion/marital | EU Blue Card / Skilled Immigration guidance + direct Personio XML | `MM/YYYY` zero-gap linter (>3mo flagged), **mandatory CEFR language levels**, exact degree titles. Stripe EUR/CHF. |
| **`nl_eu`** | Netherlands, Nordics, Western EU | A4, 1–2 pages | Photo **opt-in** (off by default); work permit banner only | NL IND Recognised Sponsors (~13.5k orgs, 8-digit KvK join) | `en-GB`, explicit EU Blue Card / HSM eligibility header, direct Recruitee API. Stripe EUR. |
| **`sg_apac`** | Singapore, MY, HK, SEA | A4, 2 pages | Photo **opt-in** (off by default); never store NRIC/FIN | **COMPASS/FCF educational guidance ONLY** (no fake EP register; T0 Copy Kit for MCF/Singpass) | `en-GB`, monthly SGD normalization, optional work-pass (Citizen/PR/EP) & notice-period header. Stripe + **PayNow**. |
| **`au`** | Australia & New Zealand | A4, 2–3 pages | **STRICT FORBID:** Photo, DOB, age, marital status | Home Affairs FOI (~33k SBS/Accredited) + **ABF Sanctioned Shield** + Sec 140GD watch | `en-AU`, capability summary + achievements, annual AUD + super normalization. Stripe AUD. |
| **`in`** | India | A4, 1–2 pages | **STRICT FORBID:** Photo, DOB, marital/caste/parent details | Domestic + outbound cross-border relocation profiles | Annual LPA normalization, upfront skills matrix & certifications, **DPDP Act (May 13, 2027)** itemized consent. **Razorpay / UPI + PPP pricing**. |
| **`gulf_mena`** | UAE, Saudi Arabia, Qatar | A4, 2 pages | Nationality, visa transferability, driving license, photo **strictly opt-in** (never default-on) | Sponsorship & iqama/residency transferability toggles | **Day-1 Arabic RTL** (`IBM Plex Sans Arabic`, CSS logical properties) + English; monthly tax-free AED/SAR + housing/transport allowance breakdown; **Saudi PDPL SDAIA SCCs + TRA**. |

### 6.2 Four-Wave Geographic & Segment Sequencing

| Wave | Window | Target Geography & Segment | Primary Data & Distribution Motion | Regulatory Milestone |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 1: Dual-Track Wedge** | **Weeks 1–12** | **1A:** Global Cross-Border Tech/Cloud/AI (UK/US/NL/DE/CA/AU/SG) + **1B:** Singapore PMET Home-Base Proving Ground & B2B2C Pilots | 7 Tier-1 Keyless ATS APIs + 6 Official Visa Registries + Free Visa Checker, Ghost Checker & LinkedIn Audit lead magnets + in-person SG outplacement/university pilots | Singapore PDPC (July 20, 2026 GenAI notices) + EU AI Act Art. 50 transparency labels live at Day 1. |
| **Wave 2: India High-Volume Expansion** | **Months 4–6** | India Tech, Global Capability Center (GCC), and Outbound Relocation Talent (`in` pack) | Razorpay/UPI integration, PPP Sprint Pass pricing (₹999–₹1,499), outbound EU/UK/SG/Gulf visa corridor funnel, Indian bootcamp & IIT/NIT/Tier-2 placement cells | Full **India DPDP Act 2023 & Rules 2025** Phase 3 readiness well ahead of **May 13, 2027** enforcement (itemized consent, erasure APIs, breach runbooks). |
| **Wave 3: Gulf / MENA Bilingual Scale** | **Months 6–9** | UAE (Dubai/Abu Dhabi) & Saudi Arabia (Riyadh Vision 2030) PMETs & Expats (`gulf_mena` pack) | Full Arabic RTL UI & dual-language CV studio, Tier 3 Guided Email Apply for Gulf SMEs, regional diaspora webinars & DIFC/Riyadh executive outplacement | **Saudi PDPL** unmodified SDAIA SCCs + documented Transfer Risk Assessment (TRA); DIFC/ADGM compliance. |
| **Wave 4: Global Institutional & Non-Tech Scale** | **Months 9–12+** | International MSc Universities (UK/NL/DE/AU/CA/US), Global Outplacement, & Broad White-Collar Verticals (Finance, Ops, Healthcare Ops, Legal) | Multi-seat annual institutional contracts ($15–$25/seat), LiveKit Voice Mock Interviews, Career Radar Alumni Referral Graph | Full SOC 2 Type I/II readiness for enterprise university/outplacement procurement. |

> [!IMPORTANT]
> **Explicit Dual-Wedge Job-Supply Architecture (Wedge 1A vs. Wedge 1B):**
> - **Wedge 1A — Global Cross-Border Tech + Visa Corridors *(Day-1 Supply-Complete B2C Engine)*:** Fully stocked from Day 1 via our **7 keyless direct ATS APIs** (Greenhouse, Lever, Ashby, SmartRecruiters, Personio, Recruitee, Workable) joined deterministically against 6 official government visa sponsor registries (`UK`, `US`, `NL`, `CA`, `IE`, `AU`). Self-serve B2C acquisition runs immediately at full Aim Queue depth with zero external board licensing dependencies.
> - **Wedge 1B — Singapore PMETs *(Day-1 Paste-URL + Multinational ATS + B2B2C Outplacement Coach Pilot)*:** Domestic Singapore SME boards (including Singpass-gated MyCareersFuture, which is never automated) are not bulk-polled at Day 1. Instead, Wedge 1B launches cleanly on Day 1 via **Paste-URL / JD-Text import + Tier 0 Copy Kit**, **multinational direct-ATS Singapore roles** (Greenhouse/Lever/Ashby/SmartRecruiters/Workable), and **B2B2C Outplacement & University Coach Pilots** — unlocking licensed APAC/Gulf regional job feeds only after passing **Gate G1** and crossing **>1,000 MAU**.

### 6.3 Mandatory Validation Gates (G1–G3 — Executed in Parallel During Weeks 1–4)

Before scaling marketing spend or locking Wave 2 investments, JobsAutopilot enforces three empirical validation gates:

| Gate | Empirical Test | Hard Pass Threshold | Pivot Action if Missed |
| :--- | :--- | :--- | :--- |
| **G1: Data & Legal Ingestion** | Verify 7 direct ATS pollers (≥15,000 live deduplicated jobs), 6 visa registry joins (≥92% precision), and legal review of SG MCF terms (never automating Singpass) | Legal + technical coverage of ≥70% of target roles across Wedge 1A/1B with 0% scraping violations | If MCF bulk read terms are restricted, keep SG MCF strictly on user Paste-URL + Tier 0 Copy Kit and prioritize direct-ATS multinational employers + Workable/SmartRecruiters feeds. |
| **G2: Willingness-to-Pay Demand** | 25 structured interviews across P1/P2/P3 + live landing page with transparent $39 Sprint Pass / $29 Pro pricing + Free Visa/Ghost Checker conversion | ≥25% interview WTP at $29–$39; ≥5% free-tool → account signup; ≥5% activated free → paid within 60 days post-launch | If SG domestic B2C volume lags while Global Cross-Border Tech (EU/UK/IN outbound) surges, weight growth budget 80/20 toward Global Cross-Border Tech + UK/EU MSc university B2B2C. |
| **G3: B2B2C Institutional Pull** | Pitch 30-seat free 30-day pilot to 5 Singapore & UK/EU university career centers, bootcamps, or outplacement firms | ≥1 signed pilot LOI within Week 4; ≥50% seat activation during pilot | Refine Coach Mode and aggregate placement report until institutional buyers sign before hiring sales headcount. |

### 6.4 Global Regulatory & Compliance Readiness Matrix (Verified December 2026)

Compliance is designed into JobsAutopilot's Country Pack architecture from Day 1 — creating an institutional moat that sloppy US-only wrappers cannot copy:

| Regulatory Regime | Verified Late-2026 Status | Scope & Impact on JobsAutopilot | Architectural Control Enforced |
| :--- | :--- | :--- | :--- |
| **EU AI Act (Reg. 2024/1689 & Digital Omnibus (EU) 2026/1744)** | **Article 50 transparency LIVE (Aug 2 / Dec 2, 2026)**; Annex III Point 4 employer high-risk deferred to Dec 2, 2027 | Candidate-side copilot is **OUT OF SCOPE** of Annex III employer hiring high-risk obligations, but **subject to Article 50 transparency** | Explicit *"AI-Assisted, Human-Verified"* notices on tailoring/screening UI; human-in-the-loop editing & submit sovereignty; zero unlabeled synthetic avatars. |
| **Singapore PDPC AI & GenAI Guidelines** | March 1, 2024 AI Recommendation Guidelines + **July 20, 2026 Generative AI Advisory Guidelines** | Governs job-scoring recommendations and GenAI resume processing for SG users | Specific AI-purpose consent notices (generic privacy clauses rejected); zero LLM vendor model training; primary data residency in `ap-southeast-1`; zero scraping behind digital barriers (no Singpass/MCF automation). |
| **India DPDP Act 2023 & Rules 2025** | Notified Nov 13–14, 2025; Phase 2 Consent Managers live Nov 13, 2026; **Phase 3 full enforcement May 13, 2027** (up to ₹250 Cr penalties) | Governs Wave 2 India Pack onboarding, consent, erasure, and breach response | Itemized per-purpose consent ledger (`consents` table), 1-click synchronous cryptographic erasure across PG + R2, Consent Manager API compatibility, automated breach notification runbook. |
| **Saudi PDPL & UAE PDPL / DIFC / ADGM** | **Saudi PDPL fully enforceable since Sept 14, 2024**; UAE Federal PDPL Executive Regs unpublished late 2026 (**DIFC & ADGM actively enforced**) | Governs Wave 3 Gulf Pack cross-border cloud/LLM processing | Contract-performance legal basis + unmodified **SDAIA Standard Contractual Clauses (SCCs)** + documented **Transfer Risk Assessment (TRA)** for LLM sub-processors; protected fields strictly opt-in. |
| **NYC Local Law 144** | Active since 2023 | Applies strictly to employers/employment agencies using AEDTs | Candidate self-service tools are **explicitly out of scope**; zero employer-side screening features in Year 1. |
| **Chrome Web Store MV3 Policy** | Enforced continuously | Governs WXT extension review and user trust warnings | Single-purpose listing, zero remotely hosted executable code, `activeTab` + `scripting` + narrow `optional_host_permissions` (eliminates scary `<all_urls>` install banner). |

---

## 7. Competitive Landscape & Battlecards (Verified Late 2026)

### 7.1 Head-to-Head Capability & Trust Matrix

| Platform | Public Pricing & Billing Ethics | Trustpilot / CWS (Late 2026) | Truth Lock (0% Hallucination) | Direct ATS + Ghost Check | Multi-Country Visa & CV Packs | Execution Safety (HITL / Local IP) | Post-Hire Retention & B2B2C |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **JobsAutopilot** | **Public:** $0 Free · $39/30d & $79/90d (0 auto-renew) · $29/mo · $5 Radar · 7d refund | *Launch Target: ≥4.7★* | **YES (DB-enforced)** | **YES (7 ATS + Crowdsourced Ghost)** | **YES (7 Visa Regs + 8 Country Packs + RTL)** | **YES (WXT MV3 HITL + Mobile Relay + Zero-CASA)** | **YES ($5 Radar + B2B2C Cohorts)** |
| **Simplify.jobs** | Hidden behind signup; $19.99/wk, $39.99/mo, $89.99/3mo; **strict no refunds** | TP 2.8–3.0★ (52% 1★) / CWS 4.8–4.9★ (500K+) | No | Partial (curated) | US/new-grad CS skew | Local extension (Workday friction) | Limited |
| **Jobright.ai** | Gated behind signup; Turbo **$39.99/mo** (hiked from $29.99), ~$17.99/wk | TP 4.8★ (2.7K+) / CWS 4.6★ (100K+) | No (Agent hallucination complaints) | Good US matching | **US-only** (H-1B only) | Waitlisted AI Agent + autofill | Insider Connections (US only) |
| **Teal HQ** | Transparent: $13/7d, $29/30d, $79/90d (acquired Ramped Dec 2025) | TP 4.2–4.3★ / CWS 4.7–4.9★ (200K) | No (manual editing) | No discovery | US/English templates | **No native autofill** shipped mid-2026 | Career coaches |
| **Huntr** | $40/mo, $90/qtr, $160/6mo (no trial) | TP 4.5★ / CWS 4.6–4.8★ (90K) | No (flowery AI text) | **Zero discovery** | US-centric | Hit-or-miss autofill | Kanban CRM only |
| **Careerflow.ai** | $8.99/wk, $23.99/mo, $44.99/mo Plus | TP 3.8★ / CWS 4.3–4.4★ (200K) | No | Minimal | US-centric | Expectation mismatch on autofill | Free LinkedIn audit |
| **Hiring.cafe** | **100% Free** ($6.8M pre-seed, **2M+ MAU**) | Cult Reddit favorite | N/A | **100K+ pages** (leaked 4,508 fakes) | US/tech-heavy; no visa DB | **Zero tailor / zero autofill / zero CRM** | None |
| **WTTJ (ex-Otta)** | Free for candidates | Heavy Reddit backlash post-rebrand | N/A | Curated (broken filters) | UK/US/FR focus | **Zero tailor / zero autofill / zero CRM** | Employer branding |
| **LinkedIn Premium AI** | **$39.99/mo** (US Nov 2026) | Employer-aligned | No | ~27% US ghost rate | Global, generic | **Bans 3rd-party bots (Nov 2025)** | Professional network |
| **Levels.fyi** | Free comp; **$1,250–$5,000** negotiation coaching | Gold-standard comp | N/A | Minimal | Global tech comp | None | Paid coaching only |
| **Wellfound** | Free for candidates | Rising scam/ghost complaints | N/A | Startup listings | Startup focus | Native apply only | Startup recruiting |
| **Spray Bots** *(Sonara, AIApply, LazyApply, Massive, LoopCV)* | $2.95→$23.95/4wk (Sonara); $29+$49 dual paywall (AIApply); $99–$999/yr (LazyApply); $59/mo (Massive) | **Massive 1.7★** · **LazyApply 2.1–2.3★** · **AIApply BBB F** | **ZERO (Spam/Hallucinations)** | None / broken | US/generic | **Cloud bots -> ATS flags & LinkedIn bans** | Negative (reputation harm) |
| **OpenAI Jobs Platform** | Announced Sept 4, 2025 for mid-2026 | **UNSHIPPED (Dec 2026)** | Unknown | Unknown | Unknown | Missed mid-2026 launch window | Open threat to monitor |

### 7.2 High-Precision Competitive Battlecards (How We Win Every Deal)

1. **vs. Simplify.jobs:** *"Simplify built fast free autofill for US CS undergrads, then locked AI tailoring behind hidden $39.99/mo pricing with strict zero refunds and clunky Workday handling. JobsAutopilot gives you public one-time Sprint pricing ($39/30d, 7-day refund), 0% hallucination proof, 8-country RenderCV formatting, official global visa registries, and Shadow DOM Workday precision."*
2. **vs. Jobright.ai:** *"Jobright proved candidates love multi-axis match scores and Insider Connections — then trapped them in a US-only $39.99/mo wall with a waitlisted agent that hallucinates answers. JobsAutopilot matches Jobright's scoring and scraping-free warm referrals globally across 7 visa jurisdictions, adds zero-hallucination DB provenance, and undercuts its monthly price by 27% ($29/mo or $79/90d)."*
3. **vs. Teal HQ & Huntr:** *"Teal and Huntr are solid manual spreadsheets and resume editors, but neither discovers direct-ATS jobs, neither verifies visa sponsors or ghost listings, and Teal still lacks native autofill while Huntr charges $40/mo with zero job discovery. JobsAutopilot replaces your entire tab sprawl in one truth-locked flow."*
4. **vs. Careerflow.ai:** *"Careerflow's best hook is its free 14-section LinkedIn audit, after which users complain about auto-renewals and buggy autofill. We ship a superior zero-scraping 14-section LinkedIn audit for free — backed by a verified Truth Ledger that powers real multi-country applications."*
5. **vs. Hiring.cafe & WTTJ (ex-Otta):** *"We love Hiring.cafe's direct-ATS philosophy — in fact, we treat Hiring.cafe users as our #1 organic funnel. Hiring.cafe stops at finding the link; JobsAutopilot adds crowdsourced ghost protection, official government visa verification, zero-hallucination RenderCV tailoring, HITL autofill, and Zero-CASA tracking."*
6. **vs. Auto-Apply Bot Graveyard (LazyApply, Sonara, AIApply, Massive, LoopCV):** *"Sending 14,000 bot applications gets you quarantined by Greenhouse Real Talent's 25% fraud filter and banned from LinkedIn. JobsAutopilot is the anti-bot: 10 verified, residential-IP, human-submitted applications beat 200 spam blasts every single week."*
7. **vs. LinkedIn Premium AI & Levels.fyi:** *"LinkedIn charges $39.99/mo to keep you swimming inside a 27% ghost-job feed with 11,000 apps/minute, while Levels.fyi charges $1,250–$5,000 for offer negotiation. JobsAutopilot gives you clean direct-ATS signal, multi-country offer math, and honest negotiation scripts inside one $39 Sprint Pass."*
8. **vs. OpenAI Jobs Platform (Contingency Posture):** *"OpenAI missed its mid-2026 launch window. Even if it launches in 2027, an employer-monetized horizontal AI talent marketplace will never build deep regional compliance packs (Singapore COMPASS/FCF, German Lebenslauf CEFR, Dutch KvK IND joins, Gulf Arabic RTL, India DPDP), strict candidate-only advocacy, or local outplacement B2B2C relationships. If OpenAI opens public job APIs, we ingest them as another source."*

---

## 8. Business Model, Honest Anti-Dark-Pattern Pricing, Unit Economics & Path to $100M+ ARR

### 8.1 The Anti-Dark-Pattern Pricing Architecture

Every competitor in this category optimizes for **short-term extraction** (sneaky weekly auto-renewals, expired credit packs, hidden cancel flows) because job seekers churn once hired. JobsAutopilot flips this entirely: **radical billing honesty** becomes our #1 viral acquisition driver on Reddit/Hacker News, while **$5/mo Career Radar** and **B2B2C institutional seats** solve structural churn permanently.

| Plan Tier | Price (USD Anchor) | PPP Localized Examples | Billing Rules | Core Entitlements & Fair-Use Caps |
| :--- | :--- | :--- | :--- | :--- |
| **Aim (Free)** | **$0 forever** | $0 globally | No credit card required | Full Master Truth Ledger + 8-Q interview, **unlimited** Global Visa Sponsor Checker, Ghost-Job Checker, CV Linter & LinkedIn 14-Point Audit, Top 10 daily scored Aim Queue jobs, **3 tailored multi-country CVs/mo**, basic autofill, Zero-CASA email tracker. |
| **30-Day Sprint Pass** *(Flagship Anti-Subscription)* | **$39 one-time** *(A/B test $29/$39/$49)* | SG: S$49 (PayNow/Card) · IN: **₹1,299 (~$15 USD)** (Razorpay/UPI) · Gulf: AED 149 | **Zero auto-renew.** Day-25 reminder. Optional explicit **+14d extension ($15)**. | Unlimited Aim Queue & scoring, up to **120 tailored verified CVs** (Global) / **60 tailored CVs** fair-use cap (India PPP ₹1,299), all 8 Country Packs, full 4-Tier HITL Apply + Mobile Relay, Grounded Cover/DM Studio, Insider Connections, Interview Dossiers, Offer Calculator, Skill-Gap Roadmap. |
| **90-Day Job Hunt Pass** *(Best Value)* | **$79 one-time** | SG: S$99 · IN: ₹2,499 · Gulf: AED 289 | **Zero auto-renew.** Covers full average 3-month search cycle. | Everything in Sprint Pass for 90 days (up to **360 tailored verified CVs** Global), priority tailoring queue, 3 Phase-2 Voice Mock credits included when live. |
| **Pro Monthly** | **$29 / month** | PPP-localized per country pack | **1-click cancel / pause** in Stripe Portal; instant downgrade to Radar. | Full unlimited Aim Queue, **75 tailored verified CVs/mo**, all tailoring/HITL/dossier/offer/skill-gap tools. |
| **Career Radar** *(Post-Hire Retention)* | **$49 / year** *(annual default)* · **$5 / month** | SG: S$65/yr (S$7/mo) · IN: ₹1,999/yr (₹199/mo) · Gulf: AED 179/yr (AED 19/mo) | 1-click transition via *"I Got Hired!"* flow (annual default eliminates small-ticket Stripe fee drag & monthly churn) | 15 dream-company direct-ATS watchlists, quarterly 3-min Truth Ledger refresh, semi-annual comp drift alert, 3 tailored CVs/mo, Alumni Referrer opt-in. |
| **B2B2C Cohort Packs** | **$15–$25 / seat** *(volume tiered)* | Invoiced annual or cohort packs (min 30 seats) | Transparent invoice / Stripe B2B; annual institutional licenses | Full 90-Day Pass per candidate + Cohort Admin Console (**strict aggregate-only analytics**) + consent-gated Coach Mode (**candidate-initiated "Submit to Coach Review Queue"** & opt-in placement outcome surveys; `< 5` executive cohorts served via individual coach grants) + co-branded placement export. |

**Fair-Play Guarantee & Transparent AI Spend Guardrails (Published Above the Fold on `/pricing`):**
- **7-Day Auto-Refund:** Full automatic refund within 7 days if **`< 10 tailored CVs`** have been generated.
- **Zero Hidden Credits:** Remaining tailored CV allowances display plainly in the top bar; unused passes never silently auto-bill.
- **Hard AI Budget Guardrails (PPP Margin Discipline):** Every paid account enforces (1) a **`$2.00/day` daily AI spend rate cap**, and (2) a **per-pass total LLM budget ceiling (`≤ 25%` of net purchase price)**: **`$3.50`** total cap on the `₹1,299 (~$15)` India PPP Sprint Pass, **`$8.00`** on the `$39` Global USD Sprint Pass, and **`$16.00`** on the `$79` 90-Day Pass — guaranteeing a ~$15 India PPP user can never burn $60 of LLM tokens.
- **Job-Loss Pause / Hardship Grant:** Active Pro users can pause billing in 1 click; verified laid-off community members qualify for sponsored cohort seats.

### 8.2 Granular Variable COGS & Unit Economics (Verified Late-2026 LLM Rates)

Because our **Multi-Model LLM Router** executes 10-Dimension Fit Scoring in **pure deterministic code (`$0.0000` LLM cost, matching ADR-12)** over cached `jd_struct` + `pgvector`, runs JD parsing / embeddings / screening Q drafts on budget fast models (`AI_MODEL_BUDGET_PRIMARY`: `gemini-2.5-flash` / `claude-3-5-haiku-latest`), and restricts frontier reasoning (`AI_MODEL_FRONTIER_PRIMARY`: `claude-sonnet-4-5-20250929` / `gpt-4.1` and `AI_MODEL_VERIFIER_PRIMARY`: `gemini-2.5-pro` / `gpt-4.1`, all swappable via env config) strictly to resume drafting and independent fact verification with **90% input-only prompt caching** on the Master Truth Ledger (output tokens are never prompt-cached), our per-application AI COGS is **`$0.0229` (prompt-cached) to `$0.0361` (uncached)**.

#### Per-Application AI COGS Breakdown

| Pipeline Step | Model Tier (Env-Configured Alias) | Avg. Tokens (In / Out) | Uncached Cost | Prompt-Cached Cost |
| :--- | :--- | :--- | :---: | :---: |
| **Amortized JD Parse + Embeddings + 3 Custom Qs** | Budget Fast (`gemini-2.5-flash` / `claude-3-5-haiku-latest`) + `text-embedding-3-small` | 8,500 / 1,500 *(JD shared)* | $0.0025 | **$0.0015** |
| **10-Dim Deterministic Fit Scoring** *(ADR-12)* | Pure deterministic Python/SQL over cached `jd_struct` + `pgvector` | 0 / 0 *(no LLM call)* | **$0.0000** | **$0.0000** |
| **Resume Drafter (YAML + Provenance)** | Frontier (`claude-sonnet-4-5-20250929` / `gpt-4.1` @ `$2 / $10 per 1M`) | 4,000 / 1,500 | $0.0230 | **$0.0158** |
| **Independent Fact-Check Reviewer** | Cross-Family Verifier (`gemini-2.5-pro` / `gpt-4.1` @ `$1.25 / $10 per 1M`) | 4,500 / 500 | $0.0106 | **$0.0056** |
| **Total AI COGS per Fully Tailored Verified App** | | | **$0.0361** | **$0.0229** |

*Prompt-Cache Accounting Note:* Input tokens on the static Master Truth Ledger prefix discount by 90% when cached, whereas **output tokens are never prompt-cached**: Drafter cached = `(4,000 × $0.20/1M = $0.0008)` + `(1,500 × $10/1M = $0.0150)` = **`$0.0158`**; Reviewer cached = `(4,500 × $0.125/1M = $0.0006)` + `(500 × $10/1M = $0.0050)` = **`$0.0056`**; Interview Prep Dossier (`5,000 in × $2/1M + 1,800 out × $10/1M`) = **`$0.0280`**.

#### Monthly / Pass Contribution Margin by Tier

| Line Item | Pro Monthly ($29/mo) *(35 apps + 2 dossiers · cap 75 CVs)* | 30-Day Global Sprint Pass ($39) *(55 apps + 3 dossiers · cap 120 CVs)* | 30-Day India PPP Sprint Pass (₹1,299 / ~$15) *(40 apps · cap 60 CVs)* | 90-Day Pass ($79) *(100 apps · cap 360 CVs)* | Career Radar ($5/mo; $49/yr default) *(2 apps + alerts)* | B2B2C Cohort Seat ($20 avg, 90d) *(55 apps avg)* |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Gross Revenue** | **$29.00** | **$39.00** | **~$15.00** (`₹1,299`) | **$79.00** | **$5.00** *($4.08/mo ann.)* | **$20.00** |
| AI Inference (`$0.0229–$0.0361/app` + 15% repair + dossiers) | −$0.98 to −$1.51 | −$1.53 to −$2.37 | −$1.05 to −$1.66 | −$2.63 to −$4.15 | −$0.12 | −$1.53 to −$2.37 |
| RenderCV Typst Compute + Cloudflare R2 + Email | −$0.08 | −$0.12 | −$0.12 | −$0.22 | −$0.03 | −$0.15 |
| Discovery ATS Infra + Amortized Regional Proxy | −$0.50 | −$0.72 | −$1.95 *(regional India proxy/infra)* | −$1.80 | −$0.15 | −$0.80 |
| Payment Processing (Stripe / Razorpay / Invoice) | −$1.14 *(Stripe)* | −$1.43 *(Stripe)* | −$0.30 *(Razorpay 2%)* | −$2.59 *(Stripe)* | −$0.45 *($0.14/mo ann.)* | −$0.25 *(invoice)* |
| Amortized Support / Refund Reserve *(2–3% steady-state)* | −$0.58 to −$0.87 | −$0.78 to −$1.14 | −$0.62 to −$0.99 | −$1.58 to −$2.37 | −$0.05 | −$0.40 |
| **Total Variable COGS** | **$3.28–$4.10** *(~$3.45 mid)* | **$4.58–$5.78** *(~$4.95 mid)* | **$4.04–$5.02** | **$8.82–$11.13** | **$0.80** *($0.49/mo ann.)* | **$3.13–$3.97** |
| **Gross Profit (Contribution before CAC)** | **$24.90–$25.72** | **$33.22–$34.42** | **$9.98–$10.96** | **$67.87–$70.18** | **$4.20** *($3.59/mo ann.)* | **$16.03–$16.87** |
| **Gross Margin %** | **85.9%–88.7%** | **85.2%–88.3%** | **66.5%–73.1%** | **85.9%–88.8%** | **84.0%** *(88.0% ann.)* | **80.2%–84.4%** |

- **Beta Margin Sensitivity (5%–8% Refund Rate):** The table above reflects steady-state 2%–3% refund/support reserves. During private/public beta (target refund ceiling `<8%` under our 7-day `< 10 tailored CVs` auto-refund policy), a **5%–8% refund rate** trims Global Sprint Pass gross margin by ~3–5 percentage points (to **`~80%–83% GM`**) and India PPP Sprint Pass gross margin to **`~62%–68% GM`** — remaining solidly contribution-positive while building trust.
- **PPP Margin Discipline (`₹1,299 / ~$15 USD`):** Because USD-denominated LLM tokens and regional board proxy infra do not deflate with local PPP pricing, India PPP carries an explicit **60 CV fair-use cap** and a **`$3.50` per-pass total LLM budget ceiling (`≤ 25%` of net purchase price)** alongside the global **`$2.00/day` daily rate cap** (`$8.00` per-pass cap on `$39` Global Sprint; `$16.00` on `$79` 90-Day Pass) — locking `66.5%–73.1% GM` even under heavy utilization.
- **Fixed Baseline Infrastructure (0–500 Users):** **~$65–$135/month** (PostgreSQL 16 + `pgvector` + `pg_textsearch` in `ap-southeast-1`, Next.js + FastAPI + Hatchet + sandboxed RenderCV containers, Cloudflare R2 + Email Routing [$0], PostHog/Langfuse free tiers, Infisical/KMS).
- **Cash-Flow Break-Even:** **5–10 paying users** ($145–$390 MRR).
- **Critical CAC Constraint:** Paid social B2C ads ($35–$60 CAC) break consumer Sprint Pass unit economics unless offset by referrals or LTV expansion. Therefore, **near-$0 CAC viral lead magnets + B2B2C institutional cohorts + Career Radar retention are structurally mandatory**, not nice-to-haves.

### 8.3 Dual-Engine Monetization, Zero-Churn Radar & B2B2C Revenue Architecture

```mermaid
flowchart TB
    TopFunnel["Near-$0 CAC Engines · Visa, Ghost, CV Linter, LinkedIn Audit"]
    FreeTier["Aim Free ($0) · Truth Ledger + Top 10 Jobs + 3 CVs/mo"]

    subgraph B2C["Engine 1: Direct B2C (86-89% Global / 68-74% India PPP GM)"]
        Sprint["30-Day Sprint Pass ($39 / INR 1,299 PPP) · 0 Auto-Renew"]
        Pass90["90-Day Job Hunt Pass ($79) · 0 Auto-Renew · 360 CVs"]
        ProMo["Pro Monthly ($29/mo) · 75 CVs/mo · 1-Click Cancel"]
    end

    subgraph Retention["Anti-Churn Post-Hire Loop (84-88% GM)"]
        Hired["User Marks Offer / Hired · Multi-Currency Offer Calc"]
        Radar["Career Radar ($49/yr default or $5/mo) · Watchlist + Brag-Doc"]
    end

    subgraph B2B2C["Engine 2: Institutional B2B2C ($15-$25/seat · 82-86% GM)"]
        Uni["Universities & MSc Programs · Annual Cohort Licenses"]
        Boot["Tech Bootcamps & Accelerators · Placement Bundles"]
        Out["Outplacement & Layoff HR · Sponsored Passes + Coach Mode"]
    end

    TopFunnel --> FreeTier
    FreeTier -->|"Activation -> Paid >= 5-8%"| Sprint
    FreeTier --> Pass90
    FreeTier --> ProMo

    Sprint --> Hired
    Pass90 --> Hired
    ProMo --> Hired
    Hired -->|"1-Click Transition (>= 25% Attach)"| Radar
    Radar -->|"Alumni Referrals & Re-Upgrade"| TopFunnel
    Radar -->|"Re-Activates Sprint"| Pass90

    Uni -->|"30-Seat Pilot -> Annual Contract"| FreeTier
    Boot --> FreeTier
    Out --> FreeTier
```

### 8.4 Revenue Trajectory Scenarios: From Bootstrapped Profitable to $100M+ ARR Category Leader

| Milestone Stage | Time Horizon | Active Paid B2C Mix | Career Radar Base ($49/yr default / $5/mo) | Institutional B2B2C Seats | Monthly Revenue (MRR) | Annualized Run Rate (ARR) | Strategic Profile |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **Stage 1: Indie Break-Even** | Month 2–3 | 10–20 Sprint/Pro users | — | 1 free 30-seat pilot | **$350–$650** | $4.2k–$7.8k | Zero burn; validates G1–G3 and 0% hallucination trust. |
| **Stage 2: $10k MRR Indie Profitable** | Month 6–8 | 210 monthly/sprint equiv ($32 blended = $6.72k) | 160 users ($800) | 3 cohorts (~125 new seats/mo @ $20 = $2.50k/mo) | **$10,020** | **$120k ARR** | ~85% blended gross margin; funds part-time ATS ops + coach calibration without dilution. |
| **Stage 3: $100k MRR Seed / Series A** | Month 14–18 | 1,800 monthly/sprint equiv ($30 blended = $54.0k) | 2,400 users ($12.0k) | 35 universities/outplacement orgs (~20k annual seats @ $20 = $33.3k/mo) | **$99,333** | **$1.19M ARR** | Multi-country (US/UK/EU/SG/IN/Gulf); defensible crowdsourced ghost & alumni moat. |
| **Stage 4: $1M+ MRR Series B Scale** | Year 3 | 16,500 monthly/sprint equiv ($30 blended = $495k) | 35,000 users ($175k) | 250 institutions + enterprise layoff contracts (~220k annual seats @ $18 = $330k/mo) | **$1,000,000** | **$12.0M ARR** | Global default Career OS across cross-border tech and APAC/EU/Gulf PMETs. |
| **Stage 5: $100M+ ARR Category Leader** | Year 5–7 | 95,000 active seekers ($32 blended = $3.04M/mo) | 450,000 passive Radar pros ($2.25M/mo) | 1,800 global universities, workforce agencies & Fortune 2000 outplacement (~1.8M annual seats @ $20 = $3.00M/mo) + Candidate-Initiated Opt-In Verified Talent API (Yr 5+, $0.50M–$1.00M/mo) | **$8.79M–$9.29M** | **$105M–$111M ARR** | Owns the verified portable Career Ledger for 5M+ global professionals (the "Stripe + Linear of Careers"). |

**Revenue Modeling & Regulatory Integrity Guardrails:**
- **Career Radar Churn Modeling & `$49/yr` Annual Default:** Monthly `$5/mo` Career Radar subscriptions are conservatively modeled at **6%–8%/mo monthly churn** (12–16 month average passive tenure), never zero-churn perpetuity. Consequently, the *"I Got Hired!"* transition flow defaults to **`$49/yr` annual billing** (saving ~18%, reducing Stripe small-ticket fee drag from 9.0% on `$5/mo` down to 3.5%, and locking 12-month passive cohort retention).
- **Stage 5 "Opt-In Verified Talent API" Scope (Year 5+ Strictly Candidate-Initiated):** Any Year 5+ Verified Talent API revenue is **strictly candidate-initiated opt-in** (a candidate explicitly chooses to share cryptographically signed `truth_nodes` proof directly with an employer they apply to) — **never** employer-side algorithmic screening, automated ranking, or recruiter database scraping. This permanently preserves **Non-Goal 3.2** (100% candidate-only alignment) and maintains our **EU AI Act Annex III** employer high-risk exemption.

---

## 9. Go-To-Market (GTM) Engine (Near-$0 CAC Distribution)

Consumer career products die when they depend on Meta/Google CPC auctions ($3–$8/click). JobsAutopilot builds a self-reinforcing, near-$0 CAC distribution machine around **four canonical zero-signup viral free tools** (across three high-utility lead-magnet pillars), **high-intent organic communities**, **open-source credibility**, and **B2B2C cohort flywheels**.

### 9.1 The Viral Free Zero-Signup Lead Magnets (4 Canonical Public Tool URLs)

| Free Tool URL | Instant Zero-Signup Value | High-Intent Programmatic SEO Surface | Conversion Trigger into Aim Account |
| :--- | :--- | :--- | :--- |
| **1. Global Visa Sponsor Checker** (`jobsautopilot.co/tools/visa-checker`) | Search any company across UK Home Office, US USCIS/DOL, NL IND (KvK), Canada LMIA, Ireland DETE, and Australia FOI/ABF Sanctioned lists in <200ms. Shows live route status, FY26 filing history, and active direct-ATS openings. | 250,000+ programmatic pages: *"Does [Company] sponsor UK Skilled Worker / US H-1B / Dutch HSM visa? (2026 Official Data)"* | *"Track live open roles at [Company] and auto-tailor a [UK/NL/US]-compliant CV → Start Free"* |
| **2. Free Ghost-Job Risk Checker** (`jobsautopilot.co/tools/ghost-check`) | Paste any job URL or JD text → returns instant `Low / Medium / High` ghost-job likelihood with transparent observable signals (ATS cross-check, posting age, repost history, evergreen language). Never defames employers. | Captures massive emotional search intent (*"is this job real"*, *"ghost job checker"*, viral Reddit/LinkedIn shares) | *"Scan your whole daily queue automatically & see why we skipped 40+ stale jobs → Start Free"* |
| **3. Multi-Country ATS CV Linter** (`jobsautopilot.co/tools/cv-lint`) | Upload a resume PDF + pick target country (`us`, `uk`, `de_dach`, `nl_eu`, `sg_apac`, `au`, `in`, `gulf_mena`) → instant compliance & ATS `pdfplumber` parse score (catches photo violations, US-Letter vs. A4, missing CEFR, orphan overflow). | High-intent templates & regional guides (*"German Lebenslauf ATS checker"*, *"Singapore PMET CV rules 2026"*, *"UK CV format linter"*) | *"Fix all 4 compliance errors & generate a truth-locked RenderCV PDF in 12 seconds → Start Free"* |
| **4. LinkedIn 14-Section Profile Audit** (`jobsautopilot.co/tools/linkedin-audit`) | Upload a standard LinkedIn "Save to PDF" export (zero browser scraping) → instant 14-section scorecard across headline keywords, About hook, metric density, O*NET/ESCO skills coverage, and cross-border work-auth clarity. | High-intent recruiter-inbound queries (*"LinkedIn profile audit free"*, *"LinkedIn headline grader"*) | *"Generate truth-locked rewrites for all 14 sections from your Master Truth Ledger → Start Free"* |

### 9.2 High-Intent Organic Communities & Open-Source Halo

- **Target Subreddits & Forums (Value-First, Zero Spam):**
  - `r/hiringcafe` (2M+ MAU discovery audience actively begging for tailoring, autofill, and ghost filtering)
  - `r/cscareerquestionsEU`, `r/IWantOut`, `r/UKJobs`, `r/AusVisa` (acute cross-border visa & country-CV pain)
  - `r/SingaporeTech`, `r/askSingapore`, `r/developersIndia`, `r/dubai` (APAC/Gulf PMET & outbound tech corridors)
  - **Hacker News (`Show HN`) & Blind:** Launch transparently with technical teardowns: *"Show HN: We built a DB-enforced zero-hallucination CV tailor (RenderCV/Typst) + local MV3 HITL autofill because cloud bots trigger Greenhouse's 25% fraud filter."*
- **Open-Source Country Ruleset Halo:** Publish `packages/country-packs/` JSON compliance schemas (MIT License) on GitHub. Invite international recruiters, relocation communities, and engineers to submit PRs refining local country rules (e.g., Swiss *Arbeitszeugnis* notes, Dutch KvK edge cases, Japanese *Rirekisho* future pack) — turning localization into a community trust moat.
- **Anti-Bot Viral Content Engine:** Publish quarterly data transparency reports using anonymized platform telemetry (e.g., *Q1 2027 Cross-Border Visa Sponsor Velocity Report* and *Direct ATS vs. Aggregator Response Latency Benchmark*), earning backlinks from tech press, newsletters, and university career blogs.

### 9.3 B2B2C Institutional 30-Seat Pilot Playbook & Viral Referral Loop

1. **The 30-Day Frictionless Pilot (Universities, Bootcamps, Outplacement & Layoff HR):**
   - **Step 1:** Offer 30 complimentary 90-Day Pass seats for 30 days to a Singapore polytechnic/university career office, UK MSc international student office, or regional outplacement firm (zero procurement red tape).
   - **Step 2:** Configure their dedicated Cohort Portal with strict privacy guarantees (**aggregate-only funnel telemetry**; zero access to student/client CVs without candidate opt-in for Coach Mode). To drive unmistakable buyer ROI under zero-PII-exposure rules, the platform provides **candidate-initiated "Submit to Coach Review Queue"** + **opt-in placement outcome confirmation surveys**, while `< 5`-seat executive outplacement cohorts operate via consent-gated coach grants rather than unmasked aggregate tables.
   - **Step 3:** Run weekly 20-minute calibration syncs with 2 career coaches (improving our local templates and fit-score calibration simultaneously).
   - **Step 4:** Deliver an executive end-of-pilot Impact Report (*applications sent, ghost jobs avoided, interview conversion uplift vs. prior cohort*) and convert to an annual **$15–$25/seat** contract (300–2,000 seats) with a public case study.
2. **Give-a-Week / Get-a-Week Peer Referral Loop:** Every active Sprint Pass or Pro user gets a personal invite link granting friends **+7 free Sprint days** (or 10 bonus tailored CVs) and crediting the referrer +7 days upon activation — engineered for target viral coefficient **K ≥ 0.25** among layoff Slack channels and university WhatsApp/Telegram groups.
3. **Alumni Referrer Flywheel:** Career Radar users who toggle *"Open to referring verified candidates"* earn their employer's standard $2,000–$10,000 internal referral bonus whenever they vouch for a Truth-Ledger-verified peer — creating an unbeatable incentive to invite job-seeking friends onto JobsAutopilot.

---

## 10. North Star Metrics, Risk Register, Kill/Pivot Triggers & 12-Month Roadmap

### 10.1 North Star & Funnel Telemetry Hierarchy

We explicitly reject raw *"applications submitted"* as a vanity metric (that is the spam-bot failure mode). Every product sprint is judged against **interview signal per unit of candidate effort**:

| Metric Tier | Metric Name | Measurement Definition | Beta Target | Scale Target (12 Mo) |
| :--- | :--- | :--- | :---: | :---: |
| **North Star** | **Qualified Interviews per Active Sprint** | Confirmed `INTERVIEW` transitions (via Zero-CASA tracker or user log) per 30-day active paid sprint | **≥2.0 interviews / sprint** *(beating user prior baseline)* | **≥3.5 interviews / sprint** |
| **Quality / Efficiency** | **Interview Conversion Rate** | `%` of tailored, verified applications reaching first interview (vs. 3.2% market average from Greenhouse 2026) | **≥7.5%** (2.3× market avg) | **≥10.0%** (3.1× market avg) |
| **Trust Integrity** | **Exported Fabrication Rate** | Verified ungrounded claims exported to PDF/DOCX across automated CI & user audits | **0.00%** (hard ship-blocker) | **0.00%** |
| **Activation** | **Upload → Confirmed Truth Ledger** | `%` of signups confirming ≥1 role & reaching first Aim Queue in <10 minutes | **≥55%** | **≥68%** |
| **Core Aha** | **Week-1 Execution Rate** | `%` of activated users tailoring ≥1 CV & applying (T0–T3) to ≥5 roles in Week 1 | **≥45%** | **≥60%** |
| **Monetization** | **Activated Free → Paid Conversion** | `%` of activated B2C users buying Sprint, 90-Day Pass, or Pro within 30 days | **≥5.0%** | **≥8.5%** |
| **Honesty / Support** | **Refund Rate & Bullet Edit Friction** | Refund requests `<8%`; candidate manual rewrite rate on tailored bullets `<35%` | `<8%` / `<35%` | `<4%` / `<22%` |
| **Anti-Churn** | **Post-Hire Career Radar Attach Rate** | `%` of hired paid users transitioning cleanly to $5/mo Radar | **≥20%** | **≥30%** |
| **Execution Health** | **Tier-1 Adapter Fill Reliability** | `%` of Greenhouse/Lever/Ashby/Workday/SmartRecruiters sessions filling ≥90% required fields | **≥85%** | **≥95%** |

### 10.2 Complete Strategic & Operational Risk Register (R1–R12) with Hard Kill/Pivot Gates

| ID | Risk Description | Likelihood / Impact | Concrete Architectural & Commercial Mitigation | Hard Kill / Pivot Trigger |
| :-: | :--- | :-: | :--- | :--- |
| **R1** | **B2C Distribution & High CAC:** Paid acquisition exceeds Sprint Pass contribution ($25–$34) | High / High | Zero paid ads in Wave 1; lead with 3 free viral lead magnets (Visa/Ghost/CV-LinkedIn Audit), Reddit/HN organic, peer referrals, and B2B2C pilots. | After 8 weeks post-public launch, if blended CAC > $35 AND free→paid < 3% with zero B2B2C LOIs → **pivot GTM to B2B2C institutional/coach-first** using identical core platform. |
| **R2** | **ATS DOM Drift & Employer Anti-Automation Hostility:** Workday/Greenhouse markup changes or policy tightening | Medium / High | Local residential-IP HITL only, zero auto-submit `.click()`, daily Playwright + Stagehand CI DOM drift canary on 5 live boards, PostHog 60-second remote adapter kill switch, instant T0 Copy Kit fallback. | If Tier-1 adapter success drops `<60%` for 14 consecutive days on top-3 ATS → auto-degrade affected ATS to Tier 0 Guided Copy Kit + focus engineering on direct partner feeds. |
| **R3** | **Mobile-Only Drop-Off (APAC/Gulf PMETs):** Chrome MV3 extensions do not run on mobile Chrome/Safari | High / High | Mobile-first thumb-swipe + button-parity triage synced via QR/15-min PKCE relay to Desktop Apply Session, plus mobile-native Tier 3 Email Apply and Tier 0 Copy Kit. | If >60% of beta users are strictly phone-only AND desktop relay completion is `<25%` → elevate Tier 0 Copy Kit + Tier 3 Email Apply + native mobile WebView assist to primary apply path. |
| **R4** | **Fabrication / Hallucination Trust Breach:** An invented skill or inflated metric reaches an employer | Low / **Severe** | Dual-Lock Drafter + Deterministic Verifier + Fresh-Context Reviewer + PostgreSQL `assert_document_exportable(doc_id, require_compiled)` DB guard + CI 150-case adversarial fabrication suite. | **ANY single confirmed unverified claim exported to a live PDF** → immediate stop-ship P0 freeze, root-cause postmortem, and golden-set regression lock before re-enabling. |
| **R5** | **Big-Tech Platform Bundling:** OpenAI Jobs Platform ships in 2027 or LinkedIn upgrades native AI apply | Medium / High | Anchor moat in candidate-only alignment, multi-country regulatory packs (EU/SG/IN/Gulf), crowdsourced ghost telemetry, and institutional B2B2C contracts. Integrate OpenAI Jobs as a feed if API opens. | If a major platform achieves parity on verified cross-border visa + truth-locked CV tailoring in Wedge 1 → double down on B2B2C university/outplacement & APAC/Gulf regional packs. |
| **R6** | **Multi-Jurisdiction Privacy & AI Regulation:** EU AI Act Art. 50, SG PDPC July 2026 GenAI rules, India DPDP May 2027, Saudi PDPL | Medium / High | DPIA before beta; explicit AI transparency badges; zero LLM training DPAs; `ap-southeast-1` primary residency + RLS; itemized DPDP consent; SDAIA SCCs + TRA; 1-click cryptographic erasure. | Unresolved regulatory objection or formal inquiry in a specific market → immediately geo-pause that Country Pack via feature flag without impacting other packs. |
| **R7** | **Discovery Data Access & Legal Exposure:** Scraping cease-and-desist or SG MCF ToS restriction | Medium / High | 7 keyless public ATS APIs (Tier 1 primary); zero LinkedIn scraping; zero Singpass automation; legal review of MCF at Gate G1; strict polite rate limits & `User-Agent` contact disclosure. | Legal counsel flags any non-Tier-1 source → remove source cleanly via feature flag within 24h; route users to Paste-URL import. |
| **R8** | **Visa Registry Drift / Entity Mismatch:** Brand name fails to match legal sponsor entity or AU Section 140GD changes schema | Medium / Medium | Deterministic KvK/UEN joins + `pg_trgm` (≥0.82) + top-2,500 `employer_aliases` + JD exclusion-clause NLP override + weekly ETL schema assertions + explicit AU FOI/ABF disclaimers. | Spot-check sponsor accuracy drops `<90%` → downgrade affected country badges to `Historical / Verify` until ETL mapping is repaired. |
| **R9** | **LLM Cost Spikes or Provider Outages:** Token price hikes or Anthropic/OpenAI/Google downtime | Low / Medium | Model-agnostic direct SDK routing (`vercel/ai` + `pydantic-ai` — explicitly avoiding Day-1 LiteLLM supply-chain risk), 90% input-cached Truth Ledger, `$2.00/day` daily rate cap + `≤ 25%` per-pass total LLM budget ceilings (`$3.50` India PPP / `$8.00` USD Sprint / `$16.00` 90-Day), automatic secondary fallback. | Blended AI COGS per tailored application exceeds **$0.08** (2× plan) for 14 consecutive days → shift Reviewer step to fine-tuned/fast tier or tighten prompt-cache hit rates. |
| **R10** | **Fit Score Calibration Failure:** Candidates distrust A–F grades or "Why Skipped" classifications | Medium / High | Pure-function explainable 10-Dim rubric + calibration against ≥300 career-coach-labeled user–job pairs per wedge + inline *"Was this grade right?"* micro-feedback loop. | Beta users rate Aim Queue grades helpful `<60%` → pause paid acquisition and recalibrate rubric weights with 3 domain coaches before scaling. |
| **R11** | **Scam / Phishing Employer Postings:** Fraudulent listings harvesting candidate PII or charging fees | Medium / High | Direct ATS provenance badge, domain-age/UEN checks, automated scam classifier (*"pay to apply"*, Telegram/WhatsApp-only contact, personal Gmail recruiter), **never** autofill passport/NRIC/bank fields. | Any confirmed scam employer passes discovery filters → immediate global domain blacklist + automated alerting rule added to ingestion pipeline. |
| **R12** | **Solo / Lean-Team Maintenance Burnout:** Adapter maintenance, customer support, and B2B2C sales competing with roadmap | High / Medium | **Explicit 3-Tier Wave 1 MVP Cut Order:** **Tier A (Ship-Blocker):** Truth Ledger + Direct ATS (Greenhouse/Lever/Ashby) + UK/US/NL Visa + `us`/`sg_apac` Packs + RenderCV + T0/T1 (GH/Lever/Ashby) + Zero-CASA Email; **Tier B (Week 6):** Workday Shadow DOM/SmartRecruiters/Personio/Recruitee + `de_dach`/`uk`/`au` Packs + Mobile Relay; **Tier C (Week 8):** Free Lead Magnet Tools + remaining registries. Automated DOM canaries, self-serve refunds, first hire = part-time ATS Ops at $5k MRR. | Missing 2 consecutive weekly delivery milestones → freeze Tier C / net-new country packs and ship Tier A + Tier B cleanly until core funnel SLOs stay green for 14 days. |

### 10.3 12-Month Sequenced Product Roadmap

| Phase & Window | Theme | Key Shipped Deliverables | Concrete Exit Gate (Definition of Done) |
| :--- | :--- | :--- | :--- |
| **Phase 0–1: MVP Build** *(Weeks 1–6)* | **Truth Core, Direct ATS, Visa, Tailor & HITL** | Monorepo (`Next.js 15` + `FastAPI` + `PostgreSQL 16/pgvector/pg_textsearch` + `Hatchet` + `Better Auth`); Master Truth Ledger + 8-Q interview + `assert_document_exportable(doc_id, require_compiled)`; 7 Direct ATS pollers; 6 official visa registries + SG COMPASS guidance; Ghost-Job v1; 3-Stage Aim Queue + "Why Skipped"; Dual-Lock Tailoring + sandboxed `RenderCV v2.8+/Typst` + `dolanmiu/docx` + **all 8 Country Compliance JSON packs scaffolded in Wave 1** (`us`, `uk`, `de_dach`, `nl_eu`, `sg_apac`, `au` active at launch; `in` Razorpay/UPI & `gulf_mena` Arabic RTL feature-flagged for Wave 2/3 GTM rollout); WXT MV3 HITL Extension (T0–T2 + Workday Shadow DOM) + Mobile Swipe-to-Desktop Relay; Zero-CASA Cloudflare Email Tracker; Stripe Sprint ($39) / 90-Day ($79) / Pro ($29) + 1-click cancel & GDPR/PDPA purge; **Free Visa Checker (`/tools/visa-checker`) & Ghost Checker (`/tools/ghost-check`)** live. | 50-JD Golden Eval Suite passes (**0.0% hallucinations**, **100% country compliance**, **≥95% `pdfplumber` recall**, **p95 < 25s**); ≥15k live ATS jobs; ≥92% visa match precision; <15s median extension autofill across 5 ATS fixtures; first 25–50 private beta users live; Gates **G1–G3** evaluated. |
| **Phase 2: Public Launch & B2B2C Pilots** *(Weeks 7–12)* | **Viral Magnets, Funnel Conversion & First Institutions** | Public Product Hunt / Show HN / Reddit (`r/hiringcafe`, `r/cscareerquestionsEU`, `r/SingaporeTech`) launch; **Free CV Linter (`/tools/cv-lint`) & LinkedIn 14-Section Audit (`/tools/linkedin-audit`)** lead magnets; Grounded Cover Letter & Cold DM Studio (F11); 1-Click Interview Prep Dossier (F12 P1); Interactive Multi-Currency Offer Calculator (F13); Tier 3 Guided Email Apply; **B2B2C Cohort Console v1** (aggregate analytics + consent-gated Coach Mode) + 2–3 Singapore/UK 30-seat pilots; PayNow SG checkout; Peer referral loop; Crowdsourced Ghost Telemetry v2 activated (`n >= 15` distinct opted-in applicants). | **≥5% activated free→paid**; **≥2.0 qualified interviews/sprint**; **$5k–$10k MRR** trajectory; ≥1 paid B2B2C conversion; refund rate `<8%`; adapter success `≥90%`. |
| **Phase 3: India Pack & Warm Referral Graph** *(Months 4–6)* | **High-Volume Corridor & Network Effects** | Unflag **`in` Country Compliance Pack** + Razorpay/UPI + PPP pricing (`₹1,299`, 60 CV cap, `$3.50` LLM ceiling); **Insider Connections / Warm Referral Finder** (F09 — LinkedIn CSV upload + past-colleague graph); **Skill-Gap Diagnostics & 30/60/90-Day Roadmaps** (F14 via O*NET + ESCO); outbound India → EU/UK/SG/US visa relocation funnels; Stagehand v4 local/CI unknown-portal selector caching; **Post-Hire Career Radar ($49/yr default / $5/mo)** beta launch; full **India DPDP Act Phase 3** compliance audit (ahead of May 13, 2027). | **$25k–$40k MRR**; ≥1,000 paid Indian & cross-border sprints; ≥20% post-hire Radar attach rate; 5+ institutional B2B2C customers across SG/UK/IN. |
| **Phase 4: Gulf RTL Pack & Voice Mock Interviews** *(Months 6–9)* | **Bilingual MENA Expansion & Live Interview Mastery** | Unflag **`gulf_mena` Country Pack** (full **Arabic RTL** UI + dual-language CV export + opt-in Gulf fields + monthly allowance offer math + Saudi PDPL SDAIA SCCs/TRA); **LiveKit (`livekit/agents`) Real-Time Voice Mock Interviews** (F12 P2); AU **Section 140GD** live API migration (upon Home Affairs portal launch); Alumni Referrer Marketplace inside Career Radar. | **$60k–$80k MRR**; ≥95% WCAG 2.2 AA & Arabic RTL pass score; <600ms Voice Mock latency at <$0.35/session COGS; 15+ institutional B2B2C accounts. |
| **Phase 5: Global Enterprise Career OS** *(Months 9–12)* | **Category Leadership & $100k+ MRR Institutional Scale** | Multi-campus university SSO/SCIM & enterprise layoff outplacement white-label portal; SOC 2 Type I audit completion; expansion beyond tech into high-value global white-collar verticals (Finance, Supply Chain/Ops, Healthcare Admin, Legal Ops); Outcome-calibrated personalized fit scoring (user-private); optional Phase-2 direct Gmail/Outlook OAuth (post-CASA Tier 2) alongside Zero-CASA default. | **$100k+ MRR ($1.2M+ ARR)**; **≥30%** Career Radar attach rate; **≥10%** tailored interview conversion rate; clear Series A metrics or self-funded multi-million-dollar profit engine. |

---

### Executive Closing Verdict

The job-search software category is bifurcating cleanly into **discredited noise factories** (which employers are actively quarantining with 25% fraud-flag rates) and **verified signal infrastructure**. By unifying a database-enforced **Master Truth Ledger**, **7 keyless direct-ATS feeds**, **7-jurisdiction official visa intelligence**, **8 deterministic RenderCV Country Packs**, **local residential-IP HITL autofill with Mobile Relay**, **Zero-CASA email tracking**, **anti-dark-pattern Sprint & Career Radar pricing**, and **privacy-preserving B2B2C institutional cohorts**, **JobsAutopilot (`jobsautopilot.co`)** owns the only defensible, globally scalable, candidate-trusted path to a **$100M+ ARR Career OS**.
