# JobsAutopilot (`jobsautopilot.co`) — Market-Readiness Audit, LaunchSim Simulation & v5 Launch Burst Spec (`MR-01`..`MR-12`)

> **Document ID:** `MASTER_BLUEPRINT/08-MARKET-READY-V5-BURST-SPEC`  
> **Version:** `v5.0` (Market-Ready Conversion, Multi-Industry Supply, True PDF, Inline Studio, Interview Prep, Referrals & Launch Track)  
> **Date:** December 2026  
> **Builds Upon:** `06-GLOBAL-STUDIO-V3-BURST-SPEC.md`, `07-BRAND-UIUX-V4-BURST-SPEC.md`, `Docs/PRE-BETA-PENDING.md`  
> **Audit Evidence:** Live runtime inspection (`http://localhost:3000`, commit `a238c1a`) + LaunchSim/MiroFish calibrated Monte Carlo simulation (`N = 1,000` agents × `52` weeks × `5` replicates = `5,000` lifecycles/scenario using `/Users/vishnuvardhanmedara/Mirofish - Simulator/launchsim/packages/engine/launchsim_engine` + `config/benchmarks.yaml` + `config/verdict.yaml`) + 2025–2026 market/Reddit WTP research.  
> **Execution Structure:** Split cleanly into **Track 1 (`MR-01`..`MR-09` — Product, Conversion & Retention Engine, zero paid external secrets required to build & test)** and **Track 2 (`MR-10`..`MR-12` — Cloud Auth, Live Billing & Launch Release Gate)**.

---

## Execution Contract for PMO (`pmo-v5`) & Parallel `burst-dev-v5` Agents

Every ticket (`MR-01`..`MR-12`) MUST strictly uphold repository invariants:
1. **File & Function Budgets:** Every created or modified source file (`*.ts`, `*.tsx`, `*.css`, `*.py`) MUST remain `<= 240` raw lines (`300` hard cap) and every function `<= 40` lines. Split helpers cleanly before crossing `220` lines.
2. **Zero-Fabrication Fact-Lock Invariant (`0.0000` Leak Rate):** Any LLM-assisted bullet rewrite (`MR-01`), inline edit (`MR-04`), interview story (`MR-07`), or outreach draft (`MR-08`) MUST pass deterministic verification against confirmed `BaseCvProfile` facts (`verifyRestitchedBullet` / `verifier.py`) or visibly flag/auto-revert unverified claims. `eval_cli.py` MUST stay `FABRICATION_RATE=0.0000`.
3. **100% Logical CSS & v4 OKLCH Contrast:** Zero physical directional Tailwind classes (`ml-/mr-/pl-/pr-/left-/right-/border-l-/border-r-/text-left/text-right`). Always use `bg-cobalt-btn text-ink-on-cobalt` on filled primary CTAs and `getMatchTone`/`getStageTone` from `@ja/ui` for fit/stage badges.
4. **HITL Extension Integrity:** Zero `.click()`, `.submit()`, or `requestSubmit()` on employer ATS Submit buttons inside `apps/extension/`. Zero LinkedIn/Singpass/CAPTCHA bypasses.
5. **Disjoint File Ownership:** Each `burst-dev-v5` worker modifies ONLY its declared `Owned Files`.

---

## Section 1 — Brutally Honest Market-Readiness & User-POV Audit

### 1.1 Executive Verdict: Are We Market Ready Today?

| Dimension | Score (`v4` Live Today) | Honest Paying-User Verdict |
| :--- | :---: | :--- |
| **Visual Craft, Brand & UI/UX** | **`8.8 / 10`** | **Best-in-class.** Direction A `Flight Director Delta`, `Archival Vellum × Cockpit Obsidian`, Spatial 3-Pane Studio, sunken Paper CV pasteboard, `⌘K` Command Palette, `⌘.` Calm/Command density, zero purple AI slop, zero console/CSP errors. Beats Simplify, Teal, AIApply, Jobright, and Huntr on visual trust. |
| **Trust & Technical Architecture** | **`8.5 / 10`** | **Category-defining moat.** `0.0000` fabrication leak rate (`160` adversarial cases), `249` countries + `32+` currencies, `8` regional CV standards (`DOCX`/`TEX`/`MD`), real PDF/DOCX parsing (`unpdf` + `mammoth`), honest HITL extension architecture. |
| **Willingness to Pay Today (`$29/mo` or `$79`)** | **`4.2 / 10`** | **Not paid-launch ready yet.** After the first 60-second visual "wow", real paying users hit **8 concrete product/supply/billing gaps** between Minutes 2 and 15 that stop credit-card conversion. |
| **Post-v5 Target (`MR-01`..`MR-12`)** | **`8.9 / 10`** | **Clear category standout** with `11.3×` simulated Trial→Paid lift (`1.6%` → `18.0%`) and `19.3×` simulated 12-month gross revenue lift per 10k target audience (`$1,244` → `$24,050`). |

### 1.2 The 8 Audited Revenue & Retention Blockers (Exact File Paths)

1. **BLOCKER #1 (`CRITICAL` — `64.0%` of Simulated Trial Drop-Off): Job Supply Ceiling (`24` Tech-Only Boards)**
   - *Evidence:* `apps/web/src/lib/jobs/live-ats.ts:11-36` hardcodes only `24` primarily US/EU software companies (`Stripe`, `Cloudflare`, `Datadog`, `Anthropic`, `Linear`, `Supabase`, etc.) capped at `20` roles/board (`288` live jobs total).
   - *User Impact:* Non-SWE candidates (Finance, Marketing, Ops, Design, Healthcare, Consulting) and candidates outside major US/EU tech hubs see `0–2` relevant live roles and abandon trial within 3 minutes.
   - *Resolution:* **`MR-03`** (`120+` multi-industry global ATS boards across 8 verticals + user-addable custom company ATS board tracker + global Remotive/Arbeitnow/Jobicy public feed adapters) + **`MR-05`** (global `Paste Any Job URL` bar inside `/studio` and `⌘K`).

2. **BLOCKER #2 (`CRITICAL` — Refund / Reddit Backlash Trap): Autopilot Copy vs Reality Paradox**
   - *Evidence:* `apps/web/src/components/marketing/pricing-section.tsx:47-49` advertises *"24/7 direct ATS auto-apply + Dream Holds"* and *"Auto-tracking email & reply pipeline"*. In reality, clicking `Run Autopilot Cycle` stages tailored rows locally in `localStorage` without submitting remote employer forms, and clicking `Quick-Fill & Open Form` gives zero feedback if the Chrome Extension is not installed.
   - *User Impact:* Paying `$29/mo` expecting cloud auto-submit and discovering a local staged queue triggers immediate Day-1 chargebacks and negative Reddit threads (the exact churn pattern hurting AIApply & FinalRound AI).
   - *Resolution:* **`MR-06`** (100% honest HITL positioning across Hero/Pricing, live `JA_EXTENSION_PING`/`PONG` companion status badge, and an interactive **Guided Apply Side-Drawer** fallback when the extension is absent).

3. **BLOCKER #3 (`CRITICAL` — Core Studio Utility): Read-Only Paper CV & `window.print()` PDF Export**
   - *Evidence:* `apps/web/src/components/cv-studio/paper-cv-sheet.tsx` is read-only; `apps/web/src/components/cv-studio/cv-export-toolbar.tsx:43-64` prints an iframe via `win.print()` instead of downloading a real PDF file.
   - *User Impact:* Candidates cannot click to tweak a tailored bullet, hide an irrelevant bullet, compare Before/After diffs inside `/studio`, or download a clean ATS-parseable `.pdf` without Chrome's ugly `about:blank` print headers.
   - *Resolution:* **`MR-02`** (true server-side `application/pdf` binary endpoint `/api/public/export-pdf` honoring `Letter` vs `A4`) + **`MR-04`** (inline click-to-edit bullets, bullet toggles, and side-by-side `[F-###]` diff view inside `/studio`).

4. **BLOCKER #4 (`HIGH` — Tailoring Quality vs Teal/Jobright/Claude): Deterministic Re-Ranking Without Fact-Locked Contextual Rewriting**
   - *Evidence:* `packages/core/src/tailoring/restitcher.ts` selects/reorders existing bullets deterministically without adapting phrasing to mirror the target JD's domain vocabulary.
   - *User Impact:* Paying users comparing our tailored CV to Teal or Claude notice their bullets were shuffled rather than sharpened for the role.
   - *Resolution:* **`MR-01`** (Fact-Locked Contextual LLM Bullet Rewriter via `/api/public/tailor` using configured LLM key with deterministic offline fallback, where EVERY LLM bullet passes `verifyRestitchedBullet()` or auto-reverts to the original verified fact!).

5. **BLOCKER #5 (`HIGH` — Post-Apply Retention Cliff): Dead/Unstyled Interview Prep & Referral Modules**
   - *Evidence:* `apps/web/src/app/(app)/tracker/[appId]/prep/page.tsx` (`51` lines) is an unstyled stub hardcoded to `SEED = { markdown: 'Led payments [tn-100]' }` hitting an unauthenticated `401` API; `apps/web/src/app/(app)/referrals/page.tsx` (`13` lines) is an unstyled stub disconnected from `AutopilotProvider`.
   - *User Impact:* Once a user gets a screening invite, they leave for FinalRound AI (`$49+/mo`) or Jobright Insider Connections instead of staying inside JobsAutopilot.
   - *Resolution:* **`MR-07`** (Grounded Role-Specific Interview Prep Studio with STAR stories mapped to verified `[F-###]` bullets + 2-min practice timer) + **`MR-08`** (Warm Referral & Insider Outreach Hub linked to active applications).

6. **BLOCKER #6 (`HIGH` — Monetization Blocker): LocalStorage-Only Persistence & Legacy `/billing` Page**
   - *Evidence:* Clearing Chrome storage wipes Base CV, Answer Vault, Loops, and Applied history; `apps/web/src/app/(app)/billing/page.tsx` (`14` lines) renders legacy inline CSS; Auth & Stripe/Razorpay enforcement remain deferred in `Docs/PRE-BETA-PENDING.md`.
   - *Resolution:* **`MR-09`** (v4-styled Billing Console + 4-tier anti-dark-pattern pricing) + **Track 2 (`MR-10` Better Auth + Postgres sync, `MR-11` Stripe/Razorpay live webhooks & entitlements)**.

7. **BLOCKER #7 (`MEDIUM` — First-Time User Clarity): Sample-Profile Ambiguity & Static ATS Badge**
   - *Evidence:* First-time visitors opening `/studio` see `"Alex Rivera"` sample data mixed with live ATS jobs without an obvious replacement banner, and `ATS Parse 100/100` is non-interactive text.
   - *Resolution:* **`MR-05`** (persistent `"Viewing Sample CV — Drop Your PDF/DOCX (10s)"` banner + clickable **Transparent ATS X-Ray Modal** showing exact matched/missing keywords and formatting compliance checks).

8. **BLOCKER #8 (`MEDIUM` — Pricing Elasticity Gap): Missing `$39` 30-Day Sprint Pass & `$12/mo` Grad/PPP Tier**
   - *Evidence:* LaunchSim simulation proved `$29/mo` leaves `New Grad / Junior Dev` at `0.00%` conversion; 2025–2026 job-seeker WTP research confirms finite 30-day Sprint Passes (`$39` zero auto-renew) outperform recurring monthly subscriptions because job hunts last 2–3.5 months.
   - *Resolution:* **`MR-09`** (`$0` Free · `$12/mo` Grad/PPP Starter · `$39` 30-Day Sprint Pass · `$79` 90-Day Sprint Pass · `$29/mo` Pro Monthly with 1-click cancel).

---

## Section 2 — LaunchSim / MiroFish Monte Carlo Market Simulation Results

Simulated using `/Users/vishnuvardhanmedara/Mirofish - Simulator/launchsim/packages/engine/launchsim_engine/aggregate/bass.py` calibrated directly to `launchsim/config/benchmarks.yaml` (`b2c_app`: `trial_rate=12.0%`, `trial_to_paid=7.0%`, `monthly_churn=8.0%`, `penetration_ceiling=25.0%`) and `launchsim/config/verdict.yaml` across `N = 1,000` synthetic agents × `52` weeks × `5` replicates (`5,000` lifecycles/scenario) with `5`-peer social-network word-of-mouth propagation. All 3 scenarios passed `OptimismWarn=False`.

### 2.1 Scenario Comparison (`5,000` Agent Lifecycles Each)

| Simulated KPI | Scenario A: Live `v4` (Today) | Scenario B: `v5` Gaps + Auth/Billing | Scenario C: `v5` + `$39` 30-Day Sprint & `$12` Grad/PPP | Lift (`A → C`) |
| :--- | :---: | :---: | :---: | :---: |
| **LaunchSim Verdict Band** | **`WEAK SIGNAL`** (`0.23×`) | **`MIXED`** (`1.77×`) | **`MIXED→PROMISING`** (`2.58×`) | **`+11.2×` mult** |
| **Annual Trial Rate** | `10.9%` | `19.4%` | **`23.0%`** | **`+2.1×`** |
| **Trial → Paid Conversion** | `1.6%` | `12.4%` | **`18.0%`** | **`+11.3×`** |
| **Month-1 Churn** | `10.0%` | `8.0%` | **`9.2%`** | Within bench |
| **Week-52 Paid Adoption** | `0.14%` | `2.56%` | **`4.04%`** | **`+28.9×`** |
| **12m Gross Rev / 10k Audience** | **`$1,244`** | **`$20,030`** | **`$24,050`** | **`+19.3×`** |
| **Optimism Check (`bass.py`)** | `False` | `False` | `False` | Calibrated |

### 2.2 Persona Cohort Conversion Breakdown (`Paid % of Total Audience`)

| Global Persona Cohort (`Weight`) | Scenario A (`v4`) | Scenario B (`v5`) | Scenario C (`v5 + Sprint/PPP`) | Primary Unlock Driver |
| :--- | :---: | :---: | :---: | :--- |
| **Employed Senior/Staff SWE (`18%`)** | `0.44%` | `3.09%` | **`4.97%`** | Inline CV edit + True PDF + Fact-Locked LLM |
| **Cross-Border Visa Engineer (`17%`)** | `0.12%` | `3.43%` | **`4.97%`** | `120+` global boards + Visa/Regional CV + Prep |
| **EU/DACH & MENA Executive (`11%`)** | `0.00%` | `3.76%` | **`4.65%`** | True A4 PDF + Non-tech/Exec boards + Cloud Sync |
| **New Grad / Junior Dev (`10%`)** | `0.00%` | `0.00%` | **`4.59%`** | `$12/mo` Grad/PPP tier + `$39` 30-day Sprint Pass |
| **Career Coach / B2B2C Cohort (`8%`)** | `0.00%` | `2.87%` | **`6.22%`** | Multi-profile transparency + Grounded Prep + Sync |
| **Laid-Off Tech / Data / PM (`16%`)** | `0.00%` | `1.93%` | **`2.57%`** | `$39` finite Sprint Pass + Interview Prep + Referrals |
| **Non-Tech (Finance/Ops/Mktg) (`20%`)** | `0.20%` | `2.27%` | **`2.07%`** | `8`-vertical global boards + Paste-Any-URL |

### 2.3 Top Trial Drop-Off Objections (Simulated)
- **Scenario A (`v4` Today):** `64.0%` Insufficient relevant jobs (`24` tech-only boards) · `11.2%` No login/cloud sync or live checkout · `9.7%` Price vs free ChatGPT/Simplify · `7.0%` Read-only CV / `window.print()`.
- **Scenario C (`v5` Launch):** Supply drop-off plunges from `64.0%` → `14.3%`; PDF/edit friction drops to `2.8%`; remaining `73.2%` non-buyers are simply zero-budget free-tier users comparing against free ChatGPT + Simplify (who become our organic top-of-funnel word-of-mouth engine via `/tools/*`!).
- **Simulation Limitations Notice (LaunchSim Protocol):** Simulated outputs use synthetic persona archetypes calibrated to B2C SaaS benchmarks (`benchmarks.yaml`) to rank bottlenecks and pricing elasticity—they explore risks and scenarios rather than guarantee real-world revenue. Validate Scenario C pricing & onboarding conversion with `20+` real beta job seekers upon Track 1 + Track 2 launch.

---

## Section 3 — 12-Pillar Competitor Feature Parity & Standout Matrix

| Demand Pillar | JobsAutopilot `v4` | JobsAutopilot `v5` (`MR-01..12`) | Simplify | Teal | Jobright | AIApply | Huntr | FinalRound AI |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Zero-Fabrication Fact-Lock (`0.0000` leak)** | **Best** | **Best (LLM + Verifier)** | No | No | Hallucinates | Hallucinates | No | N/A |
| **Global Borderless (`249` countries · `8` CV rules)** | **Best** | **Best** | US-centric | US-centric | US-centric | Generic | US-centric | Global |
| **True Server `.PDF` + `.DOCX` + `.TEX` Export** | Partial (`print()`) | **Best (`pdf-lib`/Typst)** | PDF | PDF | PDF | PDF | PDF | No |
| **Inline Click-to-Edit CV + `[F-###]` Diff** | Missing | **Full (`MR-04`)** | Basic | Yes | Basic | Basic | Yes | No |
| **Contextual LLM Tailoring (JD-Aware)** | Deterministic only | **Fact-Locked LLM (`MR-01`)** | Yes | Yes | Yes | Yes | Yes | No |
| **Multi-Industry Job Supply + Custom Boards** | Weak (`24` tech) | **Strong (`120+` + Custom + Agg)** | Strong | Clipper | Strong | Scraped | Clipper | No |
| **Paste-Any-Job-URL Instant Tailor (`Ctrl+V`)** | `/jobs` modal only | **Global in `/studio` & `⌘K`** | Yes | Yes | Yes | Yes | Yes | No |
| **HITL Extension Quick-Fill + Guided Kit** | Silent ping | **Live Handshake + Guided Kit** | Strong | Clipper | Yes | Spam bot | Clipper | No |
| **Transparent ATS X-Ray (No Black-Box Score)** | Static badge | **Interactive X-Ray (`MR-05`)** | No | Opaque | Opaque | Opaque | Basic | No |
| **Grounded Role-Specific Interview Prep** | Dead stub | **STAR Fact-Locked Studio** | No | Basic | Basic | Basic | No | Paid (`$49+`) |
| **Warm Referral / Insider Outreach Hub** | Dead stub | **Wired Hub (`MR-08`)** | No | Contacts | Strong | No | Contacts | No |
| **Fair Sprint Pass (`$39`/`$79`) + Zero Trap** | Unwired UI | **4-Tier Anti-Dark-Pattern** | `$40/mo` | `$29/mo` | `$30/mo` | Credits | `$40/mo` | No-refund trap |

---

## Section 4 — Agent Roster & Wave DAG (`MR-01`..`MR-12`)

```mermaid
flowchart TD
  subgraph TRACK1["Track 1 — Product, Conversion & Retention Engine (No Paid Cloud Secrets Required)"]
    subgraph WM0["Wave M0 — Core Intelligence, PDF Binary & Global Supply (3 Parallel)"]
      MR01["MR-01: Fact-Locked LLM<br/>Bullet Rewriter"]
      MR02["MR-02: True Server-Side<br/>.PDF Binary Export"]
      MR03["MR-03: 120+ Multi-Industry Boards<br/>& Custom Board Tracker"]
    end

    subgraph WM1["Wave M1 — Interactive Studio UX & Honest HITL (3 Parallel)"]
      MR04["MR-04: Inline Editable Paper CV<br/>+ Diff View + Real PDF Btn"]
      MR05["MR-05: ATS X-Ray Modal,<br/>Sample Banner & Global Paste-URL"]
      MR06["MR-06: Honest HITL Copy,<br/>Extension Ping & Guided Apply Kit"]
    end

    subgraph WM2["Wave M2 — High-WTP Retention & Pricing (3 Parallel)"]
      MR07["MR-07: Grounded Interview<br/>Prep Studio (/prep)"]
      MR08["MR-08: Warm Referral & Insider<br/>Outreach Hub (/referrals)"]
      MR09["MR-09: 4-Tier Sprint/PPP Pricing<br/>& Branded /billing Console"]
    end
  end

  subgraph TRACK2["Track 2 — Production Launch Readiness (Auth, Billing & Release Gate)"]
    subgraph WM3["Wave M3 — Cloud Sync, Checkout & Release QA"]
      MR10["MR-10: Better Auth UI &<br/>Postgres Cross-Device Sync"]
      MR11["MR-11: Stripe/Razorpay Checkout<br/>& Entitlement Enforcement"]
      MR12["MR-12: Full E2E Market Gate,<br/>Real PDF/Eval/Browser QA"]
    end
  end

  MR01 --> MR04
  MR02 --> MR04
  MR03 --> MR05
  MR01 --> MR05
  MR04 --> MR06
  MR04 --> MR07
  MR05 --> MR08
  MR06 --> MR09
  MR07 --> MR12
  MR08 --> MR12
  MR09 --> MR10
  MR09 --> MR11
  MR10 --> MR12
  MR11 --> MR12
```

### Agent Assignment Table (Handover Roster)

| Agent Role | Subagent Type & Model | Assigned Tickets | Ownership Boundary |
| :--- | :--- | :--- | :--- |
| **PMO Command Coordinator** | `pmo-v5` (`Model: inherit`) | Orchestrates `M0 → M1 → M2 → M3` | `gates/mr-v5/*`, wave gating, integration fixes, zero-drift checks |
| **AI & Document Systems Dev** | `burst-dev-v5` (`Model: pro`) | `MR-01` (LLM Rewriter), `MR-02` (PDF Binary) | `packages/core/src/{tailoring/llm-restitcher.ts,server/pdf.ts}`, `/api/public/{tailor,export-pdf}` |
| **Global Supply & Ingestion Dev** | `burst-dev-v5` (`Model: pro`) | `MR-03` (`120+` Boards + Aggregators) | `apps/web/src/lib/jobs/*`, `/api/public/jobs/live` |
| **Studio Editor UX Dev** | `burst-dev-v5` (`Model: pro`) | `MR-04` (Inline Paper CV + Diff + PDF) | `apps/web/src/components/cv-studio/{paper-cv-sheet,live-cv-studio-pane,cv-export-toolbar,inline-diff-panel}.tsx` |
| **Studio Discovery UX Dev** | `burst-dev-v5` (`Model: pro`) | `MR-05` (ATS X-Ray + Sample Banner + Paste-URL) | `apps/web/src/components/cv-studio/ats-xray-modal.tsx`, `workspace-studio/{sample-profile-banner,quick-url-tailor,three-pane-studio}.tsx` |
| **HITL & Extension Companion Dev** | `burst-dev-v5` (`Model: pro`) | `MR-06` (Honest Copy + Ping/Pong + Guided Kit) | `apps/extension/lib/packet-bridge.ts`, `shell/extension-status-pill.tsx`, `applied/guided-apply-drawer.tsx`, `hero-cv-upload.ts` |
| **Interview Coach UX Dev** | `burst-dev-v5` (`Model: pro`) | `MR-07` (Grounded Interview Prep Studio) | `packages/core/src/tailoring/interview-prep.ts`, `components/career/interview-prep-studio.tsx`, `app/(app)/tracker/[appId]/prep/page.tsx` |
| **Warm Referrals UX Dev** | `burst-dev-v5` (`Model: pro`) | `MR-08` (Referral & Insider Outreach Hub) | `components/career/referral-outreach-studio.tsx`, `app/(app)/referrals/page.tsx` |
| **Pricing & Commerce UX Dev** | `burst-dev-v5` (`Model: pro`) | `MR-09` (4-Tier Sprint/PPP Pricing + `/billing`) | `components/marketing/pricing-section.tsx`, `components/billing/billing-shell.tsx`, `app/(app)/billing/page.tsx` |
| **Auth & Cloud Sync Dev** *(Track 2)* | `burst-dev-v5` (`Model: pro`) | `MR-10` (Better Auth UI + Postgres Sync) | `app/(auth)/{login,signup}/page.tsx`, `app/api/v1/autopilot/state/route.ts`, `lib/autopilot/cloud-sync.ts` |
| **Billing & Entitlements Dev** *(Track 2)* | `burst-dev-v5` (`Model: pro`) | `MR-11` (Stripe/Razorpay + Quota Banners) | `lib/billing/*`, `app/api/v1/billing/*`, `components/billing/quota-banner.tsx` |
| **QA & Release Verification** | `burst-dev-v5` (`pro`) + `browser` (`flash`) | `MR-12` (Tests, Eval, Live QA, Graphify) | `apps/web/__tests__/market-ready-v5/*`, `CLAUDE.md`, `gates/mr-v5/GATES.md` |

---

## Section 5 — Detailed Blind Burst-Dev Specifications (`MR-01`..`MR-12`)

### Ticket `MR-01` — Fact-Locked Contextual LLM Bullet Rewriter (`/api/public/tailor`)
- **Wave:** `M0` · **Track:** `1` · **Depends On:** None
- **Owned Files:**
  - `packages/core/src/tailoring/llm-restitcher.ts` (NEW, `<= 190` lines)
  - `packages/core/src/tailoring/index.ts` (export `rewriteBulletsWithFactLock`, `TailorMode`)
  - `packages/core/__tests__/llm-restitcher.test.ts` (NEW)
  - `apps/web/src/app/api/public/tailor/route.ts` (NEW, `<= 120` lines)
- **Forbidden Files:** `packages/core/src/tailoring/fact-verifier.ts`, `services/engine/**`.
- **Exact Implementation Spec:**
  1. Implement `rewriteBulletsWithFactLock(input: LlmTailorInput, provider?: LlmRewriteFn): Promise<LlmTailorOutput>` in `packages/core/src/tailoring/llm-restitcher.ts`:
     - Takes `baseCv`, `loop`, `job`, and baseline deterministic `restitchCvForJob(baseCv, loop, job)`.
     - When `provider` (or server env `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY`) is available, prompts the LLM strictly to tighten/align phrasing of each original bullet toward `job.requiredSkills` & `job.title` **without introducing any new employer, date, metric, tool, or degree**.
     - Passes EVERY candidate bullet through `verifyRestitchedBullet(originalBullet, candidateBullet, baseCv)` from `fact-verifier.ts`! If ANY violation is detected (`!verdict.ok`), silently auto-reverts that bullet to the verified deterministic bullet and increments `revertedCount` (`FABRICATION_RATE` strictly `0.0000`!).
     - When no API key is configured (local dev/offline), runs an enhanced deterministic JD-terminology prioritizer returning `mode: 'deterministic_verified'` (never pretends an LLM ran when offline!).
  2. Expose `POST /api/public/tailor` validated by Zod (`baseCv`, `loop`, `job`), rate-limited via `apps/web/src/app/api/public/tools/rate-limit.ts`, returning `{ ok: true, mode, packet, revertedCount, matchedKeywords }`.
  3. Unit test (`llm-restitcher.test.ts`) MUST mock an adversarial LLM injecting fake metrics (`+300% revenue`) and unverified tools (`Rust`, `Kubernetes`) and prove `verifyRestitchedBullet` reverts `100%` of hallucinated bullets while preserving valid phrasing polish!
- **Gate (`mr-01.md`):**
  - `CHECK: pnpm --filter @ja/core test -- --run __tests__/llm-restitcher.test.ts && pnpm --filter @ja/web typecheck`
  - `EXPECT: llm-restitcher.test.ts`

---

### Ticket `MR-02` — True Server-Side `.PDF` Binary Compiler (`/api/public/export-pdf`)
- **Wave:** `M0` · **Track:** `1` · **Depends On:** None
- **Owned Files:**
  - `packages/core/package.json` (add `pdf-lib` if absent — first verify via `check-banned-deps.mjs`, `pdf-lib` is pure JS/TS zero native binary!)
  - `packages/core/src/server/pdf.ts` (NEW, `<= 220` lines)
  - `packages/core/src/server/index.ts` (or `packages/core/package.json` `./server/pdf` export)
  - `packages/core/__tests__/pdf-generator.test.ts` (NEW)
  - `apps/web/src/app/api/public/export-pdf/route.ts` (NEW, `<= 95` lines)
- **Forbidden Files:** `apps/web/src/components/**`, `packages/core/src/server/docx.ts`.
- **Exact Implementation Spec:**
  1. Build `generatePdfBuffer(payload: TailoredDocxPayload & { paperSize: 'letter' | 'A4'; theme?: CvVisualTheme }): Promise<Uint8Array>` in `packages/core/src/server/pdf.ts` using `pdf-lib` (`StandardFonts.Helvetica` / `TimesRoman` mapped to `classic_engineering` vs `modern_minimal` vs `executive_international`):
     - Sets exact physical page size: US Letter `[612, 792]` pt for `americas_letter`, ISO A4 `[595.28, 841.89]` pt for all A4 archetypes.
     - Renders crisp single-column selectable text: Name header, Headline, Contact & regional compliance strip (Work Rights / Notice / CEFR), Summary, Experience roles with right-aligned dates and wrapped bullet lines (clean pagination to Page 2 when overflow occurs), Skills, and Education — **zero browser `about:blank` print headers or footers!**
     - If `process.env.RENDERCV_SANDBOX_URL` is configured, optionally proxies to `services/rendercv-sandbox` first and falls back to `generatePdfBuffer` on timeout/error.
  2. Expose `POST /api/public/export-pdf` accepting `{ application, baseCv, archetype?, theme?, answerVault? }` and returning `Content-Type: application/pdf` with `Content-Disposition: attachment; filename="<slug>-cv.pdf"` and `%PDF-` header.
  3. Unit test verifies valid `%PDF-` magic header, page count `>= 1`, distinct `Letter` (`612×792`) vs `A4` (`595×842`) dimensions, and `bytes.length > 1500`.
- **Gate (`mr-02.md`):**
  - `CHECK: node infra/scripts/check-banned-deps.mjs && pnpm --filter @ja/core test -- --run __tests__/pdf-generator.test.ts && pnpm --filter @ja/web typecheck`
  - `EXPECT: pdf-generator.test.ts`

---

### Ticket `MR-03` — `120+` Multi-Industry Global ATS Boards, Custom Company Tracker & Public Global Aggregators
- **Wave:** `M0` · **Track:** `1` · **Depends On:** None
- **Owned Files:**
  - `apps/web/src/lib/jobs/live-boards-catalog.ts` (NEW, `<= 220` lines)
  - `apps/web/src/lib/jobs/live-aggregators.ts` (NEW, `<= 160` lines)
  - `apps/web/src/lib/jobs/live-ats.ts` (refactor to import `LIVE_BOARDS` from catalog + support `customBoards` query & vertical filtering, `<= 210` lines)
  - `apps/web/src/lib/jobs/live-types.ts` (add `industryVertical`, `CustomBoardSpec`)
  - `apps/web/src/app/api/public/jobs/live/route.ts` (support `?vertical=`, `?q=`, `?custom=provider:slug:Company`, plus merge Remotive/Arbeitnow public feeds gracefully on failure)
  - `apps/web/__tests__/market-ready-v5/global-job-supply.test.ts` (NEW)
- **Forbidden Files:** `apps/web/src/components/**`.
- **Exact Implementation Spec:**
  1. Expand `live-boards-catalog.ts` to **`100+` verified public ATS boards** partitioned cleanly across **8 industry verticals**: `Software & AI`, `Finance & FinTech`, `Product & Design`, `Marketing & Media`, `Operations & Logistics`, `Healthcare & BioTech`, `Climate & Energy`, and `Global Remote / Enterprise` spanning North America, UK/EU, MENA, APAC/India/SG, Oceania, Africa, and LATAM!
  2. Implement batched/parallel polling (`batchSize = 18` selected by requested vertical + top global mix so response stays `< 3.5s` with 15-min in-memory cache!) plus `fetchPublicAggregators()` in `live-aggregators.ts` fetching public JSON APIs (`Remotive`, `Arbeitnow`, `Jobicy` — all free public JSON endpoints with graceful `try/catch` timeout `4000ms` so zero offline failure breaks the route!).
  3. Support `?custom=greenhouse:stripe:Stripe,lever:netflix:Netflix` on `/api/public/jobs/live` so any user can track ANY company's public ATS board dynamically!
- **Gate (`mr-03.md`):**
  - `CHECK: pnpm --filter @ja/web test -- --run __tests__/market-ready-v5/global-job-supply.test.ts && node -e "const fs=require('fs');const s=fs.readFileSync('apps/web/src/lib/jobs/live-boards-catalog.ts','utf8');const m=s.match(/slug:/g)||[];if(m.length<80)process.exit(1);console.log('BOARDS_COUNT='+m.length);"`
  - `EXPECT: BOARDS_COUNT=`

---

### Ticket `MR-04` — Inline Editable Paper CV Sheet, Bullet Toggles, Side-by-Side Diff & Real `.PDF` Download
- **Wave:** `M1` · **Track:** `1` · **Depends On:** `MR-01`, `MR-02`
- **Owned Files:**
  - `apps/web/src/components/cv-studio/paper-cv-sheet.tsx` (`<= 235` lines)
  - `apps/web/src/components/cv-studio/inline-diff-panel.tsx` (NEW, `<= 160` lines)
  - `apps/web/src/components/cv-studio/live-cv-studio-pane.tsx` (`<= 235` lines)
  - `apps/web/src/components/cv-studio/cv-export-toolbar.tsx` (`<= 215` lines)
  - `apps/web/src/components/cv-studio/studio-derived.ts` (`<= 140` lines)
- **Forbidden Files:** `apps/web/src/components/workspace-studio/**`, `apps/web/src/components/shell/**`.
- **Exact Implementation Spec:**
  1. Add per-job inline editing inside `PaperCvSheet`: clicking any tailored summary or bullet opens an inline `<textarea>` right on the sheet (Escape cancels, Enter/Blur commits override into local job-edit map). Run `verifyRestitchedBullet()` on user edits: if a user adds a brand-new skill/metric not in Base CV, display an inline Amber pill (`New fact not in Base CV — [Save to Base CV]`) so zero unverified claims slip through silently!
  2. Add a subtle eye/checkbox toggle beside each bullet in Edit Mode so users can hide/show specific bullets to hit 1-page Letter/A4 targets cleanly.
  3. Add a segmented toggle above the paper pasteboard: `Paper Preview` | `Diff & Provenance` (renders `InlineDiffPanel` showing strikethrough Before → Emerald After + `[F-###]` source badge + `Re-run AI Polish` button calling `POST /api/public/tailor`!).
  4. Replace `window.print()` inside `cv-export-toolbar.tsx` `Download .PDF` button with `POST /api/public/export-pdf` downloading a real `.pdf` binary (`<slug>-cv.pdf`), keeping `Print View` as a secondary icon fallback if offline!
- **Gate (`mr-04.md`):**
  - `CHECK: rg -q "/api/public/export-pdf" apps/web/src/components/cv-studio/cv-export-toolbar.tsx && rg -q "InlineDiffPanel" apps/web/src/components/cv-studio/live-cv-studio-pane.tsx && pnpm --filter @ja/web test -- --run __tests__/global-studio-v3/three-pane-studio.test.tsx && pnpm --filter @ja/web typecheck`
  - `EXPECT: three-pane-studio.test.tsx`

---

### Ticket `MR-05` — Transparent ATS X-Ray Modal, Sample-Profile Banner & Global Paste-Any-Job-URL Bar
- **Wave:** `M1` · **Track:** `1` · **Depends On:** `MR-01`, `MR-03`
- **Owned Files:**
  - `apps/web/src/components/cv-studio/ats-xray-modal.tsx` (NEW, `<= 180` lines)
  - `apps/web/src/components/workspace-studio/sample-profile-banner.tsx` (NEW, `<= 90` lines)
  - `apps/web/src/components/workspace-studio/quick-url-tailor.tsx` (NEW, `<= 130` lines)
  - `apps/web/src/components/workspace-studio/three-pane-studio.tsx` (`<= 180` lines)
  - `apps/web/src/components/workspace-studio/suitability-feed-pane.tsx` (`<= 225` lines)
  - `apps/web/src/components/jobs-portal/portal-filter-bar.tsx` (add Industry Vertical dropdown + `Track Company Board` inline popover!)
- **Forbidden Files:** `apps/web/src/components/cv-studio/paper-cv-sheet.tsx`, `apps/web/src/components/shell/**`.
- **Exact Implementation Spec:**
  1. `AtsXrayModal`: Triggered when clicking the `ATS Parse 100/100` telemetry pill in `/studio`. Displays: (a) deterministic parser checks (single-column, selectable text, zero tables/images, regional photo/DOB compliance); (b) exact `Matched JD Keywords` (Emerald chips); (c) `Missing JD Keywords` (Amber chips with 1-click `+ I have this skill` button calling `confirmSkillInBaseCv` and immediately re-scoring!).
  2. `SampleProfileBanner`: Shown at the top of `/studio` when `state.baseCv.fullName === 'Alex Rivera'` (sample data active), with a 1-click file input (`Upload Your CV PDF/DOCX`) + `Dismiss` button so first-time users never mistake sample data for their own profile.
  3. `QuickUrlTailor`: Compact 1-line bar in `/studio` Pane 2 (`Paste any Job URL (Greenhouse, Lever, Ashby, Workday, LinkedIn…) → Instant Tailor`) calling `/api/public/jobs/import-url` and immediately selecting the imported job in Pane 3!
  4. Add Industry Vertical selector (`All Industries`, `Software & AI`, `Finance & FinTech`, `Product & Design`, `Marketing & Media`, `Operations`, `Healthcare`, `Climate`) + `+ Track Company Board` in `portal-filter-bar.tsx` wired to `/api/public/jobs/live`.
- **Gate (`mr-05.md`):**
  - `CHECK: node -e "const fs=require('fs');for(const p of ['apps/web/src/components/cv-studio/ats-xray-modal.tsx','apps/web/src/components/workspace-studio/sample-profile-banner.tsx','apps/web/src/components/workspace-studio/quick-url-tailor.tsx'])if(!fs.existsSync(p))process.exit(1);console.log('MR05_FILES_OK');" && pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint`
  - `EXPECT: MR05_FILES_OK`

---

### Ticket `MR-06` — Honest HITL Positioning, Live Extension Handshake & Guided Apply Side-Drawer
- **Wave:** `M1` · **Track:** `1` · **Depends On:** `MR-04`
- **Owned Files:**
  - `apps/extension/lib/packet-bridge.ts` (add `JA_EXTENSION_PING` → `JA_EXTENSION_PONG` with `{ version, supportedAtsCount }`, `<= 140` lines)
  - `apps/web/src/components/shell/extension-status-pill.tsx` (NEW, `<= 100` lines)
  - `apps/web/src/components/shell/app-topbar.tsx` (mount compact `<ExtensionStatusPill />` cleanly)
  - `apps/web/src/components/applied/guided-apply-drawer.tsx` (NEW, `<= 180` lines)
  - `apps/web/src/components/marketing/hero-cv-upload.ts` (honest HITL hero copy)
  - `apps/web/src/components/marketing/bento-capabilities.tsx` (honest HITL capabilities copy — remove any claim of unattended cloud auto-submit!)
- **Forbidden Files:** `apps/extension/src/apply-gate.ts`, `apps/web/src/components/marketing/pricing-section.tsx`.
- **Exact Implementation Spec:**
  1. In `packet-bridge.ts`, listen for `JA_EXTENSION_PING` on `window` and reply with `JA_EXTENSION_PONG` (`version: '0.1.0'`, `hitlEnforced: true`).
  2. `ExtensionStatusPill` sends `JA_EXTENSION_PING` on mount (`800ms` window): displays `Companion Connected` (Emerald dot) when detected, or `Guided Apply Mode` (Neutral pill opening a 1-click Extension setup / Guided Copy explainer) when not installed.
  3. `GuidedApplyDrawer`: Whenever a user clicks `Quick-Fill & Open Form` without the extension installed, opens a clean slide-over tray with: 1-click `Download Tailored .PDF`, 1-click `Copy Cover Letter`, 1-click `Copy Answer Vault Fields` (Work Auth, Notice Period, Salary Expectation, LinkedIn/GitHub URLs), and `Open Employer Application ↗` + `Mark as Submitted`!
  4. Audit all copy in `hero-cv-upload.ts` and `bento-capabilities.tsx` so zero text claims unattended cloud auto-apply — clearly state **"24/7 Discovery & Fact-Locked Tailoring + 1-Click Human-in-the-Loop Extension Quick-Fill (You always click Submit)"**.
- **Gate (`mr-06.md`):**
  - `CHECK: rg -q "JA_EXTENSION_PING" apps/extension/lib/packet-bridge.ts && rg -q "JA_EXTENSION_PING" apps/web/src/components/shell/extension-status-pill.tsx && pnpm --filter @ja/extension test && pnpm --filter @ja/web typecheck`
  - `EXPECT: passed`

---

### Ticket `MR-07` — Grounded Role-Specific Interview Prep Studio (Replaces Dead `/tracker/[appId]/prep` Stub)
- **Wave:** `M2` · **Track:** `1` · **Depends On:** `MR-04`
- **Owned Files:**
  - `packages/core/src/tailoring/interview-prep.ts` (NEW, `<= 190` lines)
  - `packages/core/src/tailoring/index.ts` (export `buildInterviewPrepDossier`)
  - `packages/core/__tests__/interview-prep.test.ts` (NEW)
  - `apps/web/src/components/career/interview-prep-studio.tsx` (NEW, `<= 220` lines)
  - `apps/web/src/app/(app)/tracker/[appId]/prep/page.tsx` (replace 51-line stub with `<InterviewPrepStudio />`)
  - `apps/web/src/components/applied/application-drawer.tsx` (wire `Prep` tab + `Open Full Prep Studio ↗` link directly to `/tracker/${app.id}/prep`)
- **Forbidden Files:** `apps/web/src/components/cv-studio/**`.
- **Exact Implementation Spec:**
  1. `buildInterviewPrepDossier(baseCv, application)` in `packages/core/src/tailoring/interview-prep.ts` deterministically maps the candidate's real verified experience bullets (`[F-###]`) and job skills into:
     - **4 Role-Tailored Behavioral STAR Prompts** (each anchored to a real employer & verified metric from `baseCv` — zero hallucinated stories!).
     - **4 Domain / Technical Deep-Dive Questions** derived from `application.restitchedPacket.matchedKeywords` + `missingKeywords` (explicitly prepping gap-bridging answers!).
     - **3 Smart Questions to Ask the Hiring Manager** + **Compensation Anchor** linking straight to `/offers`.
  2. `InterviewPrepStudio` renders v4 cards, an interactive **2-Minute Practice Timer** (`Start / Pause / Reset` in `JetBrains Mono` tabular numerals), private self-rating checkboxes (`Confident` / `Needs Polish`), and a 1-click `Download Prep Sheet (.md)` button.
- **Gate (`mr-07.md`):**
  - `CHECK: pnpm --filter @ja/core test -- --run __tests__/interview-prep.test.ts && rg -q "InterviewPrepStudio" apps/web/src/app/\(app\)/tracker/\[appId\]/prep/page.tsx && pnpm --filter @ja/web typecheck`
  - `EXPECT: interview-prep.test.ts`

---

### Ticket `MR-08` — Warm Referral & Insider Outreach Hub (Replaces Unstyled `/referrals` Stub)
- **Wave:** `M2` · **Track:** `1` · **Depends On:** `MR-05`
- **Owned Files:**
  - `apps/web/src/components/career/referral-outreach-studio.tsx` (rebuild cleanly, `<= 220` lines)
  - `apps/web/src/app/(app)/referrals/page.tsx` (replace bare 13-line stub with v4 header + `<ReferralOutreachStudio />`)
  - `apps/web/src/components/shell/app-sidebar.tsx` (add `Referrals` link under `Utilities` cleanly without exceeding line cap)
- **Forbidden Files:** `apps/web/src/components/applied/**`.
- **Exact Implementation Spec:**
  1. Connect `ReferralOutreachStudio` to `useAutopilot()` so every active application/company (`Stripe`, `Supabase`, `PostHog`, etc.) populates a company selector automatically!
  2. For any selected company + role, generate:
     - **Compliant Public Discovery Links** (zero scraping! Opens clean Boolean search queries like `site:linkedin.com/in "<Company>" ("Engineering Manager" OR "Recruiter")` in a new tab).
     - **3 Grounded Outreach Templates** (`Hiring Manager`, `Team Peer / Alumni`, `Technical Recruiter`) grounded strictly in the candidate's verified top bullet & headline (`1-click Copy` button).
     - **Lightweight Outreach Tracker** (`localStorage`-persisted list of contacts per company with stage pills: `Drafted` → `Sent` → `Replied` [Plum] → `Referred` [Emerald]).
- **Gate (`mr-08.md`):**
  - `CHECK: rg -q "useAutopilot" apps/web/src/components/career/referral-outreach-studio.tsx && pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint`
  - `EXPECT: eslint src next.config.ts`

---

### Ticket `MR-09` — Simulation-Validated 4-Tier Anti-Dark-Pattern Pricing & Branded `/billing` Console
- **Wave:** `M2` · **Track:** `1` · **Depends On:** `MR-06`
- **Owned Files:**
  - `apps/web/src/components/marketing/pricing-section.tsx` (`<= 180` lines)
  - `apps/web/src/app/(app)/billing/page.tsx` (replace raw inline styles with v4 Tailwind tokens)
  - `apps/web/src/components/billing/billing-shell.tsx` (`<= 210` lines)
- **Forbidden Files:** `apps/web/src/lib/billing/*`, `apps/web/src/app/api/v1/billing/*`.
- **Exact Implementation Spec:**
  1. Update `PRICING_TIERS` in `pricing-section.tsx` to match Scenario C simulation optimal elasticity:
     - **Free Explorer (`$0` forever):** `1` Role Loop · `120+` Global Boards · Live CV Preview · `4` Free Verification Tools.
     - **Starter / Grad & PPP (`$12 / month`):** `2` Role Loops · Unlimited Fact-Locked Tailoring & True `.PDF`/`.DOCX` Exports · ATS X-Ray · Guided Apply Kit (`student & regional PPP friendly`).
     - **30-Day Sprint Pass (`$39` one-time · Zero Auto-Renew — *Most Popular*):** Full Pro power for a focused 30-day job search sprint (`5` Parallel Loops · Interview Prep Studio · Warm Referral Hub · Priority LLM Tailoring · **never auto-renews**).
     - **90-Day Job Hunt Pass (`$79` one-time · Zero Auto-Renew) / Pro Monthly (`$29 / month`, 1-click cancel):** Extended sprint or rolling active search.
  2. Remove ALL claims of unattended cloud auto-apply from pricing bullet points (use honest **"1-Click HITL Extension Quick-Fill & Guided Apply Kit"**).
  3. Rebuild `/billing` & `BillingShell` with crisp v4 cards (`Archival Vellum × Cockpit Obsidian`), transparent **Zero-Auto-Renew Badge**, **7-Day Fair Refund Policy**, and **1-Click Cancel Guarantee** (clearly showing preview state when live Stripe/Razorpay keys are not yet configured).
- **Gate (`mr-09.md`):**
  - `CHECK: rg -q "\\$39" apps/web/src/components/marketing/pricing-section.tsx && rg -q "\\$12" apps/web/src/components/marketing/pricing-section.tsx && (rg -n "direct ATS auto-apply" apps/web/src/components/marketing/pricing-section.tsx && exit 1 || echo "MR09_HONEST_PRICING_OK") && pnpm --filter @ja/web typecheck`
  - `EXPECT: MR09_HONEST_PRICING_OK`

---

### Ticket `MR-10` — *(Track 2 — Launch)* Better Auth `/login` + `/signup` UI & Cloud Postgres Workspace Sync
- **Wave:** `M3` · **Track:** `2` · **Depends On:** `MR-09`
- **Owned Files:**
  - `apps/web/src/app/(auth)/login/page.tsx` (NEW, `<= 150` lines)
  - `apps/web/src/app/(auth)/signup/page.tsx` (NEW, `<= 150` lines)
  - `apps/web/src/lib/autopilot/cloud-sync.ts` (NEW, `<= 160` lines)
  - `apps/web/src/lib/autopilot/autopilot-provider.tsx` (optional cloud hydration + `Sync to Cloud` banner when signed in, graceful guest fallback when unauthenticated!)
  - `apps/web/src/app/api/v1/autopilot/state/route.ts` (persist full `AutopilotWorkspaceState` per tenant via RLS `withTenantContext` when `DATABASE_URL` present)
- **Forbidden Files:** `packages/db/migrations/**`.
- **Exact Implementation Spec:**
  1. Ship crisp, Direction A branded `/login` & `/signup` pages using Better Auth (`email/password`, `Passkey`, `Google OAuth` toggleable via env), preserving non-blocking Guest Preview on `/studio` so visitors still hit the 60-second Aha moment before creating an account!
  2. On first login when local `ja_autopilot_v2_state` exists, show a 1-click **"Migrate Local Workspace to Cloud"** prompt syncing Base CV, Loops, Answer Vault, and Applied applications to `/api/v1/autopilot/state`.
- **Gate (`mr-10.md`):**
  - `CHECK: node -e "const fs=require('fs');for(const p of ['apps/web/src/app/(auth)/login/page.tsx','apps/web/src/app/(auth)/signup/page.tsx','apps/web/src/lib/autopilot/cloud-sync.ts'])if(!fs.existsSync(p))process.exit(1);console.log('MR10_AUTH_SYNC_OK');" && pnpm --filter @ja/web typecheck && pnpm --filter @ja/web test`
  - `EXPECT: MR10_AUTH_SYNC_OK`

---

### Ticket `MR-11` — *(Track 2 — Launch)* Live Stripe & Razorpay Checkout + Non-Intrusive Entitlement Gates
- **Wave:** `M3` · **Track:** `2` · **Depends On:** `MR-09`, `MR-10`
- **Owned Files:**
  - `apps/web/src/lib/billing/plan-catalog.ts` (NEW, `<= 120` lines — aligns `$0`, `$12/mo`, `$39` 30d, `$79` 90d, `$29/mo` SKU definitions for Stripe + Razorpay INR PPP)
  - `apps/web/src/components/billing/quota-banner.tsx` (NEW, `<= 95` lines)
  - `apps/web/src/app/api/v1/billing/checkout/route.ts` (support all 4 paid plans cleanly)
  - `apps/web/__tests__/billing/plan-catalog.test.ts` (NEW)
- **Forbidden Files:** `apps/web/src/app/api/v1/billing/webhook/**` (keep existing idempotency verified).
- **Exact Implementation Spec:**
  1. Align `plan-catalog.ts` with Scenario C pricing (`starter_monthly_12`, `sprint_30d_39`, `sprint_90d_79`, `pro_monthly_29`) + INR PPP mappings for Razorpay.
  2. Never discard user edits or block downloading already-created drafts behind a mid-workflow paywall trap; show calm `QuotaBanner` explaining remaining loops/tailors with 1-click Sprint Pass option.
- **Gate (`mr-11.md`):**
  - `CHECK: pnpm --filter @ja/web test -- --run __tests__/billing/ && pnpm --filter @ja/web typecheck`
  - `EXPECT: passed`

---

### Ticket `MR-12` — End-to-End Market-Readiness Release Gate, Real PDF/Eval Verification & Browser Walkthrough
- **Wave:** `M3` · **Track:** `1 & 2` · **Depends On:** All active track tickets
- **Owned Files:**
  - `apps/web/__tests__/market-ready-v5/market-ready-e2e.test.tsx` (NEW)
  - `CLAUDE.md` (point Section 1 #1 to `08-MARKET-READY-V5-BURST-SPEC.md`)
  - `Docs/PRE-BETA-PENDING.md` (mark completed Auth/Billing items `[x]` if Track 2 ran, leaving only production cloud env secrets)
  - `gates/mr-v5/{PLAN.md,GATES.md,mr-01.md..mr-12.md}`
- **Exact Implementation Spec:**
  1. Write `market-ready-e2e.test.tsx` verifying: real PDF export header (`%PDF-`), inline CV edit + Fact-Lock warning on unverified claim, ATS X-Ray modal open/skill-confirm, Sample Profile Banner dismissal, Interview Prep STAR grounding, Referral Hub company binding, and 4-tier honest pricing rendering.
  2. Execute full verification:
     - `node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs`
     - `uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q` (`FABRICATION_RATE=0.0000`)
     - `pnpm turbo run typecheck lint test && pnpm --filter @ja/web build`
     - Live `next start -p 3000` verification: `POST /api/public/export-pdf` returns `%PDF-` binary, `GET /api/public/jobs/live` returns multi-industry roles (`>= 5` verticals), live Chromium walkthrough across `/`, `/studio` (inline edit + diff + ATS X-Ray + Paste-URL + `.pdf`), `/jobs` (vertical filter + custom board), `/applications` → `/tracker/[appId]/prep`, `/referrals`, `/billing`, `/offers`, `0` console/CSP/5xx errors!
     - `graphify update .` and lock `gates/mr-v5/GATES.md` (`ALL MET`).
- **Gate (`mr-12.md`):**
  - `CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && uv run python services/engine/app/tailoring/eval_cli.py && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "MR_V5_RELEASE_READY_OK"`
  - `EXPECT: MR_V5_RELEASE_READY_OK`

---

## Section 6 — Verbatim TypeScript & API Contracts (Zero-Guesswork Reference)

### 6.1 `packages/core/src/tailoring/llm-restitcher.ts` (`MR-01`)
```ts
export type TailorMode = 'llm_verified' | 'deterministic_verified';

export interface LlmTailorOutput {
  readonly mode: TailorMode;
  readonly packet: RestitchedCvPacket;
  readonly revertedCount: number;
  readonly matchedKeywords: readonly string[];
}
```

### 6.2 `packages/core/src/server/pdf.ts` (`MR-02`)
```ts
export interface PdfExportOptions {
  readonly paperSize: 'letter' | 'A4';
  readonly theme: CvVisualTheme;
}

export function generatePdfBuffer(
  payload: TailoredDocxPayload,
  options: PdfExportOptions,
): Promise<Uint8Array>;
```

### 6.3 `apps/web/src/lib/jobs/live-types.ts` (`MR-03`)
```ts
export type IndustryVertical =
  | 'all'
  | 'software_ai'
  | 'finance_fintech'
  | 'product_design'
  | 'marketing_media'
  | 'operations_logistics'
  | 'healthcare_biotech'
  | 'climate_energy'
  | 'global_remote';

export interface CustomBoardSpec {
  readonly company: string;
  readonly provider: LiveAtsProvider;
  readonly slug: string;
  readonly vertical: Exclude<IndustryVertical, 'all'>;
}
```

### 6.4 `apps/extension/lib/packet-bridge.ts` Handshake (`MR-06`)
```ts
export interface ExtensionPingMessage {
  readonly type: 'JA_EXTENSION_PING';
  readonly nonce: string;
}

export interface ExtensionPongMessage {
  readonly type: 'JA_EXTENSION_PONG';
  readonly nonce: string;
  readonly version: string;
  readonly hitlEnforced: true;
  readonly supportedAtsCount: number;
}
```

### 6.5 `packages/core/src/tailoring/interview-prep.ts` (`MR-07`)
```ts
export interface StarPromptCard {
  readonly id: string;
  readonly question: string;
  readonly groundedFactLabel: string;
  readonly verifiedBullet: string;
  readonly talkingPoints: readonly string[];
}

export interface InterviewPrepDossier {
  readonly applicationId: string;
  readonly company: string;
  readonly roleTitle: string;
  readonly behavioralCards: readonly StarPromptCard[];
  readonly domainQuestions: readonly { question: string; focusSkill: string; gapWarning: boolean }[];
  readonly questionsToAsk: readonly string[];
}
```
