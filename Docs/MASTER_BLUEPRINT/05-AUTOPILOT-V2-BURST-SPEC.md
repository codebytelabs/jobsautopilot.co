# JobsAutopilot v2 — Master Product, UI/UX & Parallel Burst Execution Specification

> **Document ID:** `05-AUTOPILOT-V2-BURST-SPEC.md`  
> **Status:** `ACTIVE SUPERSEDING PRODUCT & UI/UX CONTRACT (v2.0)`  
> **Intended Audience:** Low-Reasoning Parallel Burst Dev Agents (`AP-01`..`AP-12`) & Orchestrator  
> **Golden Rule for Burst Agents:** Follow this blueprint **verbatim**. Every data model, CSS utility, file split (`<= 240` lines/file, `<= 35` lines/function), UI section, copywriting string, interactive state transition, and verification command is already designed here. Do **not** simplify pages into minimal 40-line skeletons, do **not** invent new compliance jargon, and do **not** touch files listed as **Off-Limits**.

---

## 1. Vision Reset & Product Law ("Engine Under the Hood, Autopilot on Stage")

### 1.1 Why v1 Was Rejected vs. What JobsAutopilot v2 Delivers

Users visiting `jobsautopilot.co` want an **intelligent, multi-profile job hunting autopilot** — upload one Base CV, answer a 60-second questionnaire about target countries/roles/profiles, and watch an automation engine continuously pull matching jobs globally, **dynamically re-stitch and re-angle their Base CV + screening answers for each role track & job description**, auto-apply around the clock (with smart dream-company holds), and give them a crystal-clear live dashboard of everything applied and every email reply.

Version 1 leaked internal backend concepts onto the front stage (`"VERIFIED TRUTH LEDGER · 8 COUNTRY PACKS · HUMAN SUBMIT GATE"`, `"Try Free Visa Checker"`, academic `Newsreader` serif typography, and 40-line stub pages). **JobsAutopilot v2** puts the **Autopilot Consumer Experience** on stage while keeping our factual verification, ghost-job detection, country formatting, and official visa sponsor checks running **silently and invisibly inside the engine**.

| Dimension | Old v1 Experience (REJECTED) | New JobsAutopilot v2 Experience (REQUIRED) |
| :--- | :--- | :--- |
| **First Impression (`/`)** | White ledger card: *"Aim sharp. Tailor truthfully... Build Truth Ledger / Try Free Visa Checker"* + 4 SEO tool tiles | Linear / Vercel / Raycast Silicon Valley AI SaaS UI: *"Upload your CV once. Put your entire job hunt on Autopilot."* + interactive live *1 Base CV -> 3 Role Loops -> Re-Stitched CV -> Auto-Applied* pipeline |
| **Core Mental Model** | Single profile, manual "Truth Node" auditing, manual "Copy Kit" | **1 Base CV -> Multiple Parallel Role Profile Loops -> Dynamic Per-Job Re-Stitching -> 24/7 Hybrid Autopilot -> Live Applied Transparency** |
| **App Navigation** | 7 jargon-heavy tabs (`Today`, `Aim Queue`, `Truth Ledger`, `Apply Relay`, `Tracker`, `Offers`, `Settings`) | **5 Plain-English Tabs**: `Autopilot` · `Jobs Portal` · `Applied` · `My Profiles & CVs` · `Settings` |
| **Autonomy Model** | Pure manual click-through | **Hybrid Autopilot ON by default**: 24/7 Direct ATS auto-apply for matching roles, automatic **Dream-Role Hold** at `92%+` (optional 1-click sign-off), and automatic pause into `Needs 1-Click Action` for CAPTCHAs/logins/Workday |
| **Visual Aesthetic** | Beige archival ledger + `Newsreader` editorial serif | Dark-hero Obsidian + Crisp Light/Dark workspace toggle, `Geist` geometric sans everywhere + `JetBrains Mono` (`tabular-nums`) live telemetry counters, 1px hairline bento cards |
| **SEO Public Tools** | Dominating 80% of homepage above the fold | Cleanly tucked inside the **Marketing Footer** under *"Free Career Utilities"* (`/tools/*` preserved intact for SEO & existing tests) |

### 1.2 Competitive Benchmark & Our 10x Unfair Advantage

Synthesizing `AIApply.co`, `LoopCV`, `UseMassive`, `Jobright.ai`, and top Reddit (`r/jobs`, `r/cscareerquestions`, `r/recruitinghell`) & X feedback:

1. **Multi-Profile Loops (`LoopCV` / `UseMassive` strength, upgraded):** Senior candidates rarely hunt for a single narrow title or a single city. A candidate with one 7-year CV might simultaneously target:
   - **Loop 01:** *Senior Backend Engineer* across **US & Remote ($140k+)** — emphasizing distributed Go/Rust APIs and p99 latency.
   - **Loop 02:** *AI Platform Engineer* across **UK, Netherlands & Singapore** — emphasizing RAG pipelines, eval harnesses, and LLM orchestration.
   - **Loop 03:** *Founding Full-Stack Engineer* across **Global Remote Startups** — emphasizing 0-to-1 product shipping, Next.js/TypeScript, and Stripe monetization.
   JobsAutopilot v2 lets one Base CV power **2 to 5 parallel Role Loops** with independent regions, work modes, stretch levels, and autonomy switches.
2. **Solving `AIApply` / `Simplify` Black-Box Anxiety (Full Transparency Drawer):** The #1 Reddit complaint about auto-apply bots is *"black-box spam — it hallucinated skills I don't have or sent a generic PDF and I don't know what I applied to."* JobsAutopilot v2 solves this cleanly:
   - **Dynamic Re-Stitching (0% Hallucination, 100% Angle Optimization):** Every application re-orders sections, swaps keywords to match the JD phrasing, and tunes achievement emphasis using ONLY verified facts from the user's Base CV — never inventing degrees, titles, or fake companies.
   - **Click Any Applied Job to Inspect Everything:** Every row in `Applied` opens an interactive **Application Transparency Drawer** showing the exact *Before vs. Re-Stitched* CV diff, exact screening Q&A answers sent, `.docx` download, and interview prep talking points.
3. **Silent Intelligence Under the Hood:** While competing bots blast dead evergreen postings or companies that reject visas, our engine silently drops stale ghost postings, surfaces `"✓ Visa Friendly"` tags when official sponsor registries match (only on cross-border loops), and enforces regional CV formatting automatically without lecturing users about compliance.

### 1.3 Front-Stage Consumer Vocabulary & Banned Jargon Rule

Low-reasoning burst agents MUST strictly obey this vocabulary contract across all UI copy in `(marketing)`, `(app)/layout.tsx`, `/onboarding`, `/autopilot`, `/jobs`, `/applications`, `/profiles`, and `/settings`:

| NEVER Show in New v2 UI Headings / Nav / CTAs | ALWAYS Use This Plain-English Consumer Label |
| :--- | :--- |
| `Truth Ledger` / `Build Truth Ledger` / `Truth Node` | **`My Profiles & CVs`** / **`Upload Base CV`** / **`Base CV Facts`** |
| `8 Country Packs` / `CEFR rules` | **`Global Regions (US, UK, EU, SG, UAE, IN, AU, Remote)`** / **`Local CV Formatting`** |
| `Human Submit Gate` / `Apply Relay` / `Copy Kit` | **`Autopilot ON`** · **`Needs 1-Click Action`** · **`Browser Quick-Fill`** |
| `Fabrication Gate 0.0%` | **`✓ 100% Grounded in Your CV`** |
| `Aim Queue` / `Review Band` / `Stretch Band` | **`Jobs Portal`** · **`Best Match (85%+)`** · **`Smart Stretch`** |
| `Ghost-Job Risk Engine` | **`✓ Verified Active Role`** |
| `Archival Ledger` | **`JobsAutopilot · Hybrid AI Engine`** |

---

## 2. System Architecture, Workflows & Existing Repo Protection Map

### 2.1 End-to-End Multi-Loop Autopilot Architecture

```mermaid
flowchart LR
  U["1. User Uploads Base CV (PDF / DOCX) + 60s Questionnaire"] --> B["2. Parsed Base CV Profile (Real Roles, Metrics, Skills)"]
  B --> L1["Loop 01: Senior Backend (US / Remote)"]
  B --> L2["Loop 02: AI Platform (UK / EU / SG)"]
  B --> L3["Loop 03: Founding Engineer (Global Remote)"]
  L1 --> D["3. Global ATS Discovery + Silent Ghost & Visa Filter"]
  L2 --> D
  L3 --> D
  D --> R["4. Dynamic CV Re-Stitcher & Screening Q&A Generator"]
  R --> G{"5. Hybrid Autopilot Gate"}
  G -->|"Direct ATS + Full Autopilot or Below 92% Threshold"| A1["Auto-Applied 24/7 by Engine"]
  G -->|"Dream Role 92%+ Hold / CAPTCHA / Login / Workday"| A2["Needs 1-Click Action Tray + Chrome Companion"]
  A1 --> T["6. Applied Dashboard + Before/After CV Diff Drawer + Reply Tracking"]
  A2 --> T
```

### 2.2 Parallel Burst Agent Execution DAG (`AP-01` to `AP-12`)

```mermaid
flowchart TD
  AP01["Wave A0 Gatekeeper: AP-01 Core Autopilot Schemas"] --> AP02["Wave A1: AP-02 DB Migration 0005 + Parity Tests"]
  AP01 --> AP03["Wave A1: AP-03 Pure TS Re-Stitcher + Loop Matcher"]
  AP03 --> AP04["Wave A1: AP-04 Rich Seed Data + Dual-Mode Store + API"]
  AP04 --> AP05["Wave B: AP-05 Root Typography + Dark/Light Hero Landing"]
  AP04 --> AP06["Wave B: AP-06 5-Tab App Shell + Redirects + Theme"]
  AP04 --> AP07["Wave B: AP-07 2-Min Multi-Loop Onboarding Wizard"]
  AP04 --> AP08["Wave B: AP-08 Tab 1 Autopilot Command Center"]
  AP04 --> AP09["Wave B: AP-09 Tab 2 Jobs Portal + Live Re-Stitch Inspector"]
  AP04 --> AP10["Wave B: AP-10 Tabs 3-5 Applied Drawer + Profiles + Settings"]
  AP05 --> AP11["Wave C1: AP-11 Extension Companion Sync + Zero-Submit Tests"]
  AP06 --> AP11
  AP08 --> AP11
  AP09 --> AP11
  AP10 --> AP11
  AP11 --> AP12["Wave C2: AP-12 A11y / RTL Tests + Full Monorepo Build Gate"]
```

### 2.3 Hard Safety & Platform Compliance Rails (Mandatory Across All Code)

1. **Direct ATS Autopilot vs. Browser 1-Click Hold:**
   - **Auto-Apply Supported Directly (Tier 1 Engine):** Public ATS endpoints (Greenhouse, Lever, Ashby, SmartRecruiters, Recruitee, Personio) when `loop.isActive === true` and either `loop.autopilotMode === 'full_autopilot'` OR (`loop.autopilotMode === 'dream_review'` AND `job.matchScore < loop.dreamThreshold`).
   - **Automatic Hold to `Needs 1-Click Action` (Zero Bypass Allowed):**
     - `job.matchScore >= loop.dreamThreshold` (`92%` default) when `loop.autopilotMode === 'dream_review'`;
     - `loop.autopilotMode === 'copilot'`;
     - Any portal protected by a **CAPTCHA / anti-bot check** (`Turnstile`, `reCAPTCHA`, `hCaptcha`), **login wall**, **Workday / Taleo / iCims multi-step browser form**, or sensitive **EEO / criminal / legal attestation** question.
2. **Hard Extension & Scraper Prohibitions (Checked Automatically by `infra/scripts/check-invariants.mjs`):**
   - `apps/extension/` MUST contain **ZERO** `.click(`, `.submit(`, or `requestSubmit(` calls (enforced by `apps/extension/__tests__/zero-submit.test.ts` and `apply-gate.test.ts`). The Chrome Companion ONLY auto-fills Role Loop CV fields + drafted screening answers and shows a helpful banner guiding the user's own click.
   - **ZERO** LinkedIn scraping (`linkedin.com/jobs`, `voyager/api`, `li_at`) and **ZERO** Singpass/Corppass automation anywhere in `services/` or `apps/extension/`.
   - **ZERO** CAPTCHA solving/bypass logic anywhere in the codebase.

### 2.4 Existing Repo Inventory & Regression Traps (DO NOT BREAK)

There are **50 existing Vitest test files** and **94 Python pytest tests** in the repository. Low-reasoning burst agents MUST obey these 4 protection rules:

1. **Preserve Legacy Test Targets in Existing Component Directories:**
   - Existing unit tests in `apps/web/__tests__/{onboarding,queue,tracker,tailor,relay,lead-magnets,orgs-admin}/*` import components directly from:
     - `apps/web/src/components/onboarding/*` (`fact-deck.test.tsx`)
     - `apps/web/src/components/queue/*` (`aim-queue.test.tsx`, `paste-url-modal.test.tsx`, `split-pane.test.tsx`)
     - `apps/web/src/components/tracker/*` (`kanban.test.ts`)
     - `apps/web/src/components/tailor/*`, `apply-relay/*`, `copy-kit/*`, `truth-ledger/*`, `lead-magnets/*`
     - `apps/web/src/app/(marketing)/tools/**` (`public-tools.test.tsx`)
     - `apps/web/src/app/api/v1/privacy/purge/route.ts` (`account-purge.test.ts` testing `DELETE_MY_ACCOUNT`)
   - **Rule:** NEVER delete or break signatures of those existing tested components or `/api/v1/privacy/purge`. Build ALL new v2 UI in **disjoint new directories**:
     - `apps/web/src/components/marketing/`
     - `apps/web/src/components/shell/`
     - `apps/web/src/components/onboarding-v2/`
     - `apps/web/src/components/autopilot/`
     - `apps/web/src/components/jobs-portal/`
     - `apps/web/src/components/applied/`
     - `apps/web/src/components/profiles/`
     - `apps/web/src/components/settings/`
2. **DB Schema Parity & RLS Tests (`packages/db/__tests__/`):**
   - `schema-parity.test.ts` currently asserts `expect(sqlTables).toHaveLength(38)` against `0002_core_tables.sql` and checks `Object.values(schema)` equals `sqlTables`. Ticket `AP-02` MUST add `0005_profile_loops.sql`, export `profileLoops` in `packages/db/src/schema/index.ts`, AND update `schema-parity.test.ts` (to inspect `0002_core_tables.sql` + `0005_profile_loops.sql` = `39` tables) AND `rls-isolation.test.ts` (to verify `profile_loops` RLS).
3. **Strict Static Invariants (`check-invariants.mjs` + ESLint + Stylelint):**
   - **Max 300 raw lines per file** across `apps/*/src`, `apps/extension/*`, `packages/*/src`, `services/*/app` (design every file for **<= 240 lines**).
   - **Max 40 lines per function** in ESLint (design every React component / helper for **<= 35 lines** by extracting clean sub-components).
   - **TypeScript `strict: true`**, explicit return types on ALL exported functions (`ReactElement`, `Promise<Response>`, etc.), zero `any`.
   - **100% Logical CSS** (`margin-inline-start` -> `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`; NEVER `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `border-l`, `border-r`, `text-left`, `text-right`).
   - **Browser Boundary:** Client components/hooks under `apps/web/src/components` and `@ja/core/{types,jobs,scoring,tailoring,product}` MUST NEVER import `@ja/db`, `@ja/core/server/*`, `node:fs`, `node:crypto`, or `pg`.
4. **Offline-First & Postgres-Ready Architecture:**
   - Docker/PostgreSQL may not be running in local browser previews (`localhost:3000`). Therefore, `AutopilotProvider` + `/api/v1/autopilot/*` MUST ship with a rich, realistic, immediately interactive workspace state (persisted to `localStorage` under `ja_autopilot_v2_state` in client mode and backed by Drizzle when a live DB session exists). Zero blank loading screens, zero crashing `500` errors offline.

---

## 3. Verbatim Data Contracts, Database Migration & BFF Store Architecture

### 3.1 Verbatim `packages/core/src/types/autopilot.ts` (Copy Exact)

Ticket `AP-01` creates `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/types/autopilot.ts` with these exact Zod schemas and TypeScript types (`~215` lines, strictly browser-safe):

```typescript
import { z } from 'zod';

export const AutopilotModeSchema = z.enum(['full_autopilot', 'dream_review', 'copilot']);
export type AutopilotMode = z.infer<typeof AutopilotModeSchema>;

export const StretchModeSchema = z.enum(['strict', 'smart_restitch', 'stretch_pivot']);
export type StretchMode = z.infer<typeof StretchModeSchema>;

export const WorkArrangementSchema = z.enum(['remote', 'hybrid', 'onsite']);
export type WorkArrangement = z.infer<typeof WorkArrangementSchema>;

export const ActionHoldReasonSchema = z.enum([
  'dream_role_hold',
  'captcha_or_login',
  'portal_1click',
  'copilot_review',
]);
export type ActionHoldReason = z.infer<typeof ActionHoldReasonSchema>;

export const ApplicationStageSchema = z.enum([
  'auto_applied',
  'needs_1click',
  'screening',
  'interview',
  'offer',
  'archived',
]);
export type ApplicationStage = z.infer<typeof ApplicationStageSchema>;

export const BaseCvExperienceSchema = z.object({
  id: z.string().min(1),
  roleTitle: z.string().min(1),
  company: z.string().min(1),
  period: z.string().min(1),
  location: z.string().min(1),
  bullets: z.array(z.string().min(1)).min(1),
});
export type BaseCvExperience = z.infer<typeof BaseCvExperienceSchema>;

export const BaseCvProfileSchema = z.object({
  fullName: z.string().min(1),
  headline: z.string().min(1),
  location: z.string().min(1),
  summary: z.string().min(1),
  skills: z.array(z.string().min(1)),
  education: z.string().min(1),
  languages: z.array(z.string().min(1)),
  experiences: z.array(BaseCvExperienceSchema),
  sourceFileName: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type BaseCvProfile = z.infer<typeof BaseCvProfileSchema>;

export const ProfileLoopStatsSchema = z.object({
  matchedCount: z.number().int().nonnegative(),
  restitchedCount: z.number().int().nonnegative(),
  autoAppliedCount: z.number().int().nonnegative(),
  needsActionCount: z.number().int().nonnegative(),
  repliesCount: z.number().int().nonnegative(),
});
export type ProfileLoopStats = z.infer<typeof ProfileLoopStatsSchema>;

export const ProfileLoopSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  roleTitles: z.array(z.string().min(1)).min(1),
  targetCountries: z.array(z.string().min(1)).min(1),
  workModes: z.array(WorkArrangementSchema).min(1),
  minSalaryUsd: z.number().int().nonnegative(),
  currency: z.string().length(3),
  stretchMode: StretchModeSchema,
  autopilotMode: AutopilotModeSchema,
  dreamThreshold: z.number().int().min(75).max(99),
  dailyLimit: z.number().int().min(1).max(30),
  visaSponsorshipNeeded: z.boolean(),
  isActive: z.boolean(),
  highlightedSkills: z.array(z.string().min(1)),
  accentAngle: z.string().min(1),
  stats: ProfileLoopStatsSchema,
});
export type ProfileLoop = z.infer<typeof ProfileLoopSchema>;

export const RestitchedBulletDiffSchema = z.object({
  id: z.string().min(1),
  experienceLabel: z.string().min(1),
  originalBullet: z.string().min(1),
  restitchedBullet: z.string().min(1),
  matchedKeywords: z.array(z.string()),
  groundedFactLabel: z.string().min(1),
});
export type RestitchedBulletDiff = z.infer<typeof RestitchedBulletDiffSchema>;

export const ScreeningQaItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  needsHumanInput: z.boolean(),
});
export type ScreeningQaItem = z.infer<typeof ScreeningQaItemSchema>;

export const RestitchedCvPacketSchema = z.object({
  tailoredHeadline: z.string().min(1),
  tailoredSummary: z.string().min(1),
  reorderedSkills: z.array(z.string().min(1)),
  bulletDiffs: z.array(RestitchedBulletDiffSchema),
  screeningQa: z.array(ScreeningQaItemSchema),
  atsCompatibilityScore: z.number().int().min(0).max(100),
});
export type RestitchedCvPacket = z.infer<typeof RestitchedCvPacketSchema>;

export const PortalJobSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().min(1),
  countryCode: z.string().min(2).max(12),
  workMode: WorkArrangementSchema,
  salaryLabel: z.string().min(1),
  salaryMinUsd: z.number().int().nonnegative(),
  atsProvider: z.enum(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters', 'Workday', 'Direct']),
  directAutoApplySupported: z.boolean(),
  hasCaptchaOrLoginWall: z.boolean(),
  visaFriendly: z.boolean(),
  verifiedActive: z.boolean(),
  postedAgo: z.string().min(1),
  matchedLoopId: z.string().min(1),
  matchScore: z.number().int().min(0).max(100),
  matchReasons: z.array(z.string().min(1)),
  requiredSkills: z.array(z.string().min(1)),
  descriptionSummary: z.string().min(1),
  sourceUrl: z.string().min(1),
  status: z.enum(['discovered', 'queued', 'needs_1click', 'applied', 'skipped']),
});
export type PortalJob = z.infer<typeof PortalJobSchema>;

export const AutopilotActivityEventSchema = z.object({
  id: z.string().min(1),
  timestampLabel: z.string().min(1),
  loopId: z.string().min(1),
  loopName: z.string().min(1),
  jobId: z.string().optional(),
  company: z.string().min(1),
  roleTitle: z.string().min(1),
  actionType: z.enum([
    'discovered',
    'restitched',
    'auto_applied',
    'held_dream_role',
    'paused_captcha',
    'reply_received',
  ]),
  summary: z.string().min(1),
});
export type AutopilotActivityEvent = z.infer<typeof AutopilotActivityEventSchema>;

export const AppliedApplicationSchema = z.object({
  id: z.string().min(1),
  jobId: z.string().min(1),
  loopId: z.string().min(1),
  loopName: z.string().min(1),
  company: z.string().min(1),
  roleTitle: z.string().min(1),
  location: z.string().min(1),
  salaryLabel: z.string().min(1),
  atsProvider: z.string().min(1),
  matchScore: z.number().int().min(0).max(100),
  stage: ApplicationStageSchema,
  holdReason: ActionHoldReasonSchema.optional(),
  appliedVia: z.enum(['autopilot_24_7', '1click_approved', 'browser_companion']),
  appliedAtLabel: z.string().min(1),
  latestNote: z.string().min(1),
  restitchedPacket: RestitchedCvPacketSchema,
  interviewPrepPoints: z.array(z.string().min(1)),
});
export type AppliedApplication = z.infer<typeof AppliedApplicationSchema>;

export const AutopilotGlobalSettingsSchema = z.object({
  masterAutopilotEnabled: z.boolean(),
  dailyApplicationCap: z.number().int().min(1).max(30),
  dreamRoleThreshold: z.number().int().min(80).max(99),
  holdDreamRolesForReview: z.boolean(),
  pauseOnCaptchaOrLogin: z.boolean(),
  preferVisaSponsors: z.boolean(),
  blockedCompanies: z.array(z.string()),
  inboundTrackingEmail: z.string().email(),
  onboardingCompleted: z.boolean(),
  lastCycleAtLabel: z.string().min(1),
});
export type AutopilotGlobalSettings = z.infer<typeof AutopilotGlobalSettingsSchema>;

export const AutopilotWorkspaceStateSchema = z.object({
  baseCv: BaseCvProfileSchema,
  loops: z.array(ProfileLoopSchema),
  jobs: z.array(PortalJobSchema),
  applications: z.array(AppliedApplicationSchema),
  activityFeed: z.array(AutopilotActivityEventSchema),
  settings: AutopilotGlobalSettingsSchema,
});
export type AutopilotWorkspaceState = z.infer<typeof AutopilotWorkspaceStateSchema>;
```

### 3.2 Verbatim SQL `0005_profile_loops.sql` & Drizzle `loops.ts` (Ticket `AP-02`)

**File:** `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/migrations/0005_profile_loops.sql`

```sql
-- =============================================================================
-- 0005_profile_loops.sql — Multi-Profile Role Loops for JobsAutopilot v2
-- =============================================================================

CREATE TABLE profile_loops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role_titles TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    target_countries TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    work_modes work_mode_type[] NOT NULL DEFAULT ARRAY['remote', 'hybrid']::work_mode_type[],
    min_salary_usd INTEGER NOT NULL DEFAULT 0,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    stretch_mode TEXT NOT NULL DEFAULT 'smart_restitch',
    autopilot_mode TEXT NOT NULL DEFAULT 'full_autopilot',
    dream_threshold SMALLINT NOT NULL DEFAULT 92,
    daily_limit SMALLINT NOT NULL DEFAULT 10,
    visa_sponsorship_needed BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    highlighted_skills TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    accent_angle TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_profile_loops_name CHECK (length(trim(name)) > 0),
    CONSTRAINT chk_profile_loops_stretch CHECK (stretch_mode IN ('strict', 'smart_restitch', 'stretch_pivot')),
    CONSTRAINT chk_profile_loops_mode CHECK (autopilot_mode IN ('full_autopilot', 'dream_review', 'copilot')),
    CONSTRAINT chk_profile_loops_threshold CHECK (dream_threshold BETWEEN 75 AND 99),
    CONSTRAINT chk_profile_loops_daily_limit CHECK (daily_limit BETWEEN 1 AND 30)
);

CREATE INDEX idx_profile_loops_user_active ON profile_loops (user_id, is_active);

ALTER TABLE profile_loops ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_loops FORCE ROW LEVEL SECURITY;

CREATE POLICY p_profile_loops_owner
    ON profile_loops
    TO ja_app, ja_worker
    USING (user_id = current_app_user_id())
    WITH CHECK (user_id = current_app_user_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON profile_loops TO ja_app, ja_worker;
```

**Important Regression Check for `AP-02`:**
1. Create `packages/db/src/schema/loops.ts` defining `export const profileLoops = pgTable('profile_loops', { ... })` with **100% matching snake_case SQL column names** (`id`, `user_id`, `name`, `role_titles`, `target_countries`, `work_modes`, `min_salary_usd`, `currency`, `stretch_mode`, `autopilot_mode`, `dream_threshold`, `daily_limit`, `visa_sponsorship_needed`, `is_active`, `highlighted_skills`, `accent_angle`, `created_at`, `updated_at`).
2. Add `export * from './loops';` in `packages/db/src/schema/index.ts`.
3. Update `packages/db/__tests__/schema-parity.test.ts`: read BOTH `0002_core_tables.sql` AND `0005_profile_loops.sql`, assert `expect(sqlTables).toHaveLength(39)`, and assert exact column parity across all `39` tables.
4. Update `packages/db/__tests__/rls-isolation.test.ts`: add a dedicated `it('verifies 0005_profile_loops.sql enables + forces RLS on profile_loops', ...)` test assertion.

### 3.3 Dual-Mode State Engine & Offline-Resilient BFF API (`AP-04`)

Because developers and users run `apps/web` locally (`pnpm --filter @ja/web dev`) even when Docker/PostgreSQL 16 is offline, the BFF API + React Workspace Provider MUST operate smoothly in **Dual-Mode**:

1. **Client Workspace Provider (`apps/web/src/lib/autopilot/autopilot-provider.tsx`):**
   - Initializes cleanly from `INITIAL_AUTOPILOT_STATE` (SSR-safe, zero hydration mismatch), then on mount reads `localStorage.getItem('ja_autopilot_v2_state')` (merging/restoring user mutations across reloads) and calls `GET /api/v1/autopilot/state` when available.
   - Exposes cohesive typed actions via `useAutopilot()`:
     - `toggleMasterAutopilot(): void`
     - `toggleLoopActive(loopId: string): void`
     - `updateLoop(loopId: string, patch: Partial<ProfileLoop>): void`
     - `createLoop(input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop`
     - `updateBaseCv(patch: Partial<BaseCvProfile>): void`
     - `updateSettings(patch: Partial<AutopilotGlobalSettings>): void`
     - `runAutopilotCycle(): { autoApplied: number; heldFor1Click: number }` — Scans matching `discovered` jobs across active Role Loops using `restitchCvForJob()` from `@ja/core/tailoring`, moves direct-ATS eligible jobs immediately to `Applied` (`auto_applied`), moves `>=dreamThreshold` in `dream_review` or CAPTCHA/Workday portals to `Needs 1-Click Action`, updates per-loop counters, and prepends live timestamped entries to `activityFeed`!
     - `applyOrApproveJob(jobId: string, mode?: '1click_approved' | 'browser_companion'): void` — Instantly transitions a `discovered` or `needs_1click` job into `auto_applied` / `applied`, generating its full `RestitchedCvPacket` and prepending to `applications` and `activityFeed`.
     - `moveApplicationStage(applicationId: string, stage: ApplicationStage): void`
     - `importCustomJob(input: { url: string; title: string; company: string; location: string; loopId: string; description: string }): PortalJob`
     - `completeOnboarding(payload: { baseCv: BaseCvProfile; loops: ProfileLoop[]; settings: Partial<AutopilotGlobalSettings> }): void`
     - `resetDemoWorkspace(): void` — One-click reset back to the curated flagship seed state.
2. **Server / BFF Routes (`apps/web/src/app/api/v1/autopilot/*`):**
   - `GET /api/v1/autopilot/state` and `PUT /api/v1/autopilot/state`: Returns `200 OK` JSON `{ ok: true, persistence: 'postgres' | 'local_workspace', data: AutopilotWorkspaceState }` (attempts DB when `DATABASE_URL` & session cookie exist, otherwise returns clean curated default state — never `500`!).
   - `POST /api/v1/autopilot/run-cycle`: Accepts `{ state }` validated by `AutopilotWorkspaceStateSchema`, executes the pure `@ja/core/tailoring` cycle on the server, and returns updated `{ data, summary: { autoApplied, heldFor1Click } }`.
   - `POST /api/v1/autopilot/apply`: Accepts `{ jobId, baseCv, loop, mode }`, returns compiled `AppliedApplication` + `RestitchedCvPacket` using `restitchCvForJob()`.

---

## 4. Silicon Valley UI/UX Design System & All 7 Screen Blueprints

### 4.1 Linear / Vercel / Raycast Design Tokens & Styling Rules

Do **NOT** write custom CSS files with physical directions (`left`, `right`, `margin-left`, `padding-right`). Use the existing Tailwind v4 `@theme` design tokens already configured in `apps/web/src/app/globals.css`:

- **Surfaces & Hairline Borders:**
  - `bg-canvas` (deep obsidian in `[data-theme="dark"]`, crisp off-white in `light`), `bg-surface`, `bg-surface-subtle`
  - `border-border` (`1px` subtle hairline), `border-border-strong`
- **Text Hierarchy:**
  - `text-ink` (primary crisp white / ink charcoal), `text-ink-secondary`, `text-ink-tertiary`
- **Semantic Signals:**
  - **Cobalt (Autopilot Primary Action / Active Glow):** `bg-cobalt`, `text-cobalt`, `bg-cobalt-tint`
  - **Emerald (Autopilot ON / Auto-Applied / Verified Active / Visa Friendly):** `bg-emerald`, `text-emerald`, `bg-emerald-tint`
  - **Amber (Needs 1-Click Action / Dream Hold / CAPTCHA Pause):** `bg-amber`, `text-amber`, `bg-amber-tint`
  - **Crimson (Paused / Destructive):** `bg-crimson`, `text-crimson`, `bg-crimson-tint`
- **Typography Contract:**
  - Every UI heading (`h1`, `h2`, `h3`, brand wordmark) uses `font-sans` (`Geist`) with tight tracking (`tracking-tight`, `font-semibold`). **NEVER apply `font-serif`** on buttons, page titles, cards, or navigation!
  - Every live score (`96%`), application counter (`142`), salary figure (`$175k–$215k`), and timestamp (`2m ago`) uses `className="tabular-telemetry"` (`JetBrains Mono`, tabular numerals) wrapped in `<bdi dir="ltr">` when mixed inside RTL prose.
- **100% Logical Tailwind CSS Cheatsheet (MANDATORY FOR ALL AGENTS):**
  - Horizontal spacing: `ms-*`, `me-*`, `ps-*`, `pe-*` (NEVER `ml-*`, `mr-*`, `pl-*`, `pr-*`)
  - Positioning: `start-*`, `end-*` (NEVER `left-*`, `right-*`)
  - Borders & text alignment: `border-s`, `border-e`, `text-start`, `text-end` (NEVER `border-l`, `border-r`, `text-left`, `text-right`)
- **Theme Initialization & Toggle (`AP-05` + `AP-06`):**
  - Default the marketing landing showcase (`(marketing)/page.tsx`) with `data-theme="dark"` obsidian container energy (or document `data-theme` persisted via `localStorage` `'ja_theme'`, defaulting to `'dark'` on `/` and user-togglable via Sun/Moon button in both the Marketing Navbar and the App Topbar so Light & Dark modes both shine).
- **Anti-Skeleton Rule:**
  - Every component file MUST stay **`<= 240` raw lines** and every function **`<= 35` lines**, achieving richness through **clean composition** (splitting 1 large screen into 4–5 focused sub-components) — NEVER by stripping features down to a 40-line empty placeholder card.

---

### 4.2 Surface 1 — Flagship Marketing Landing Page (`/`) — Ticket `AP-05`

**Purpose:** Immediately show any job seeker — in under 5 seconds — that **JobsAutopilot** takes 1 Base CV, spins up multiple targeted Role Loops across countries, dynamically re-stitches their CV + screening answers for every job, and puts applications on 24/7 Autopilot with full transparency.

```text
+-------------------------------------------------------------------------------------------+
| [●] JobsAutopilot     How It Works   Role Loops   Live Demo   Pricing   [Dashboard] [Start Free] |
+-------------------------------------------------------------------------------------------+
|                       [ ● Hybrid Autopilot Engine · 24/7 Multi-Region ]                   |
|                                                                                           |
|            Upload your CV once.                                                           |
|            Put your entire job hunt on Autopilot.                                         |
|                                                                                           |
|  Spin up multiple Role Loops across US, UK, EU & APAC. JobsAutopilot discovers live       |
|  roles, dynamically re-stitches your real CV to every JD, and auto-applies 24/7 —         |
|  while holding dream companies for your 1-click sign-off.                                 |
|                                                                                           |
|      [ ⚡ Launch My Autopilot -> (/onboarding) ]    [ Open Live Workspace (/autopilot) ]   |
+-------------------------------------------------------------------------------------------+
|  INTERACTIVE LIVE PIPELINE DEMO (Click any Role Loop pill to watch CV re-stitching live)  |
|  +--------------------+   +--------------------------------+   +------------------------+ |
|  | 1. YOUR BASE CV    |   | 2. CLICKABLE ROLE LOOPS        |   | 3. LIVE RE-STITCH &    | |
|  | alex_rivera_cv.pdf |-->| [● Loop 1: Senior Backend · US]|-->|    AUTO-APPLIED FEED   | |
|  | 7 yrs Distributed  |   | [  Loop 2: AI Platform · UK/SG]|   | Summary & bullets glow | |
|  | Systems · Go/TS/AI |   | [  Loop 3: Founding Eng · Rem] |   | Stripe 96% [1-Click]   | |
|  +--------------------+   +--------------------------------+   | Linear 91% [Auto-Sent] | |
|                                                                +------------------------+ |
+-------------------------------------------------------------------------------------------+
|  BENTO GRID (4 Sleek Cards)                                                               |
|  [ 01 Multi-Profile Role Loops ]   [ 02 Dynamic Per-Job CV Re-Stitching (0% Hallucinated) ]|
|  [ 03 24/7 Hybrid Autopilot + Dream Hold ]  [ 04 Silent Ghost Filter & Visa Tagging ]     |
+-------------------------------------------------------------------------------------------+
|  SIMPLE PRICING STRIP                                                                     |
|  Free Forever (1 Loop · Full Portal) | Autopilot Pro $29/mo (5 Loops · 24/7 Apply) | Sprint|
+-------------------------------------------------------------------------------------------+
|  FOOTER                                                                                   |
|  JobsAutopilot · Product (/autopilot, /jobs, /onboarding) · Free Career Utilities (/tools/*)|
+-------------------------------------------------------------------------------------------+
```

**Exact Sub-Component File Split (`apps/web/src/components/marketing/`):**
1. `marketing-navbar.tsx` (`<= 110` LOC): Glass sticky header with logo mark + pulse dot, anchors (`#pipeline`, `#features`, `#pricing`), Theme Toggle, `"Open Workspace"` (`/autopilot`), and `"Start Autopilot"` (`/onboarding`). **No `"Free Tools"` button hogging the top navbar!**
2. `hero-autopilot.tsx` (`<= 120` LOC): Crisp geometric `font-sans` hero headline, subtle radial Cobalt/Emerald ambient glow, 2 crisp CTAs, and clean consumer stat bar (`3–5 Parallel Role Loops · Zero Invented Skills · Full Application Diffs`).
3. `live-pipeline-demo.tsx` (`<= 220` LOC): **Interactive 3-column simulator** where visitors click Loop 1, Loop 2, or Loop 3 and immediately see:
   - Column 1: `alex_rivera_base_cv.pdf` parsed summary & real base bullets.
   - Column 2: Selected Role Loop config (Target Regions, Work Mode, Mode badge `Full Autopilot` vs `Dream Hold 92%+`, Autonomy toggle preview).
   - Column 3: Live re-stitched bullet highlight (`Before` dimmed vs. `Re-Stitched for Loop` glowing Emerald/Cobalt) + ticking 3-row live `Auto-Applied` / `Held 96%` mini-feed.
4. `bento-capabilities.tsx` (`<= 140` LOC): 4 structured bento cards with clean telemetry badges.
5. `pricing-section.tsx` (`<= 140` LOC): Clean 3-tier pricing strip linking to `/onboarding` or `/billing`.
6. `marketing-footer.tsx` (`<= 120` LOC): Clean multi-column footer placing the 4 free public utilities under **"Free Career Utilities"**: `/tools/visa-checker`, `/tools/ghost-check`, `/tools/cv-lint`, `/tools/linkedin-audit` (plus `/tools`).

---

### 4.3 Surface 2 — 5-Tab App Shell & Command Topbar (`(app)/layout.tsx`) — Ticket `AP-06`

**Navigation Structure (Strict 5-Tab Limit):**
1. **`Autopilot`** -> `/autopilot` (badge showing active loops count e.g. `3`, pulsing green dot when `masterAutopilotEnabled`)
2. **`Jobs Portal`** -> `/jobs` (badge showing live matched jobs waiting e.g. `18`)
3. **`Applied`** -> `/applications` (badge showing total tracked applications e.g. `8+`)
4. **`My Profiles & CVs`** -> `/profiles`
5. **`Settings`** -> `/settings`

**Top Command Bar (`app-topbar.tsx`):**
- Start slot: Master status pill button (`● Autopilot ON` green pulse / `Autopilot Paused` subtle) that toggles `settings.masterAutopilotEnabled` immediately + summary text (`3 Active Loops · Daily cap 15`).
- End slot:
  - **`⚡ Run Autopilot Cycle`** button (`bg-cobalt text-surface` — dispatches `runAutopilotCycle()`, briefly shows crisp inline feedback banner e.g. `"Cycle complete: 2 auto-applied, 1 held for 1-click sign-off"`!).
  - **`+ New Loop`** secondary button (opens `new-loop-modal.tsx` from any page!).
  - **`ThemeToggle`** (`Dark` / `Light` toggle button updating `document.documentElement.dataset.theme`).

**Legacy Route Clean Redirects (`AP-06`):**
- Keep `/today/page.tsx` -> `redirect('/autopilot')`
- Keep `/queue/page.tsx` -> `redirect('/jobs')`
- Keep `/tracker/page.tsx` -> `redirect('/applications')`
- Keep `/ledger/page.tsx` -> `redirect('/profiles')`
- Mobile bottom bar (`md:hidden`) renders all **5 tabs** cleanly in a 5-column responsive bar.

---

### 4.4 Surface 3 — 2-Minute Multi-Profile Onboarding (`/onboarding`) — Ticket `AP-07`

```text
+----------------------------------------------------------------------------------+
|  JobsAutopilot · Setup Wizard          [1 Base CV] -> [2 Loops] -> [3 Regions] -> [4 Launch]
+----------------------------------------------------------------------------------+
|  Step 1: Drop your Base CV (PDF or DOCX)   -- or click [ Load Sample Senior CV ]  |
|  +----------------------------------------------------------------------------+  |
|  |  Uploaded: Alex_Rivera_Principal_2026.pdf · Parsed: 7 yrs · 14 Skills      |  |
|  +----------------------------------------------------------------------------+  |
|  Step 2: Pick & Tune Your Role Loops (Multi-Profile Targeting)                   |
|  [x] Loop 1: Senior Backend Engineer    Stretch: [Smart Re-Stitch v]  Mode: [Autopilot ON]|
|  [x] Loop 2: AI Platform Engineer       Stretch: [Smart Re-Stitch v]  Mode: [Dream Hold 92%]|
|  [x] Loop 3: Founding Full-Stack Eng    Stretch: [Stretch Pivot v]    Mode: [Autopilot ON]|
|  [ + Add Custom Role Loop ]                                                      |
|  Step 3: Regions, Work Mode, Salary & Work Authorization                         |
|  Countries: [US] [UK] [EU/DE/NL] [SG] [UAE] [IN] [AU] [Global Remote]             |
|  Minimum Comp: [$140,000 USD v]   Work Modes: [x Remote] [x Hybrid] [ On-Site]   |
|  [x] Prioritize visa-sponsoring employers when applying outside home country      |
|  Step 4: Hybrid Autopilot Autonomy                                               |
|  (●) Hybrid Autopilot (Recommended): Auto-apply 24/7, hold 92%+ Dream Roles      |
|  ( ) Full Autopilot: Auto-apply every direct match up to daily cap               |
|  ( ) Copilot Only: Prepare tailored CVs & queue everything for 1-click sign-off  |
|                                        [ ⚡ Save & Start My Autopilot -> /autopilot ]
+----------------------------------------------------------------------------------+
```

**Note for `AP-07`:** Create all wizard UI inside `apps/web/src/components/onboarding-v2/*` and wire `apps/web/src/app/(app)/onboarding/page.tsx` to render `<OnboardingWizard />`. Leave `apps/web/src/components/onboarding/fact-deck.tsx` completely untouched so `apps/web/__tests__/onboarding/fact-deck.test.tsx` continues passing 100%!

---

### 4.5 Surface 4 — Tab 1: Autopilot Command Center (`/autopilot`) — Ticket `AP-08`

```text
+----------------------------------------------------------------------------------+
| KPI BENTO STRIP (5 tabular-mono cards)                                           |
| [Active Loops: 3] [Matched Today: 24] [CVs Re-Stitched: 19] [Auto-Applied: 11] [Replies: 3]
+----------------------------------------------------------------------------------+
| ACTIVE ROLE LOOPS (Multi-Profile Grid)                       [ + New Role Loop ] |
| +-----------------------------+  +-----------------------------+  +------------+ |
| | ● Loop 1 · ON   [Autopilot] |  | ● Loop 2 · ON  [Dream 92%+] |  | Loop 3 · ON| |
| | Senior Backend Engineer     |  | AI Platform Engineer        |  | Founding   | |
| | US · Global Remote · $155k+ |  | UK · NL · SG · Visa Friendly|  | Remote     | |
| | Angle: Distributed Go & p99 |  | Angle: RAG, Evals & Agents  |  | 0->1 Ship  | |
| | Sent: 6  | Held: 1 | Reply:2|  | Sent: 3  | Held: 2 | Reply:1|  | Sent: 2    | |
| | [Pause] [Edit Loop] [Run]   |  | [Pause] [Edit Loop] [Run]   |  | [Edit]     | |
| +-----------------------------+  +-----------------------------+  +------------+ |
+---------------------------------------------+------------------------------------+
| NEEDS YOUR 1-CLICK ACTION (Dream & CAPTCHA) | LIVE AUTOPILOT ACTIVITY STREAM     |
| +-----------------------------------------+ | 2m ago · Auto-Applied -> Linear    |
| | Stripe · Staff Infrastructure Engineer  | |   Re-stitched 3 bullets · Loop 1   |
| | 96% Match · Dream-Role Hold (>=92%)     | | 11m ago · Held (>=92%) -> Stripe   |
| | Re-stitched: Led Kafka zero-loss migr...| |   Awaiting your 1-click sign-off   |
| | [Inspect CV Diff] [⚡ Approve & Send]    | | 24m ago · Reply -> Vercel Labs     |
| +-----------------------------------------+ |   Recruiter invited to tech screen |
| | Datadog · Principal SRE (Workday/Login) | | 42m ago · Auto-Applied -> Raycast  |
| | Paused cleanly at portal login gate     | |   Answered 4 screening Qs · Loop 3 |
| | [Open Portal & Quick-Fill] [Mark Sent]  | |                                    |
+---------------------------------------------+------------------------------------+
```

---

### 4.6 Surface 5 — Tab 2: Jobs Portal (`/jobs`) — Ticket `AP-09`

- **Filter Bar (`portal-filter-bar.tsx`):** Search box (`Title, company, skill`), Role Loop selector pills (`All Loops`, `Loop 01`, `Loop 02`, `Loop 03`), Country pill filter (`All`, `US`, `UK`, `NL`, `SG`, `UAE`, `IN`, `AU`, `Remote`), Toggle `"Direct Auto-Apply Only"`, Toggle `"Visa Friendly Only"`, and **`+ Paste Job URL`** button (opens `import-job-modal.tsx` so users can paste any company career URL and instantly score + re-stitch against any Role Loop!).
- **Master-Detail Split Pane:**
  - **Left Column (`portal-job-list.tsx`):** Clickable job cards showing Company, Role Title, Location + Country badge, Salary pill, Match % badge (`96%`), matched Loop chip, and clean consumer pills: `⚡ Auto-Apply Ready` (Emerald) or `🔒 Portal 1-Click` (Amber), `✓ Verified Active`, and `✓ Visa Friendly` (shown when `job.visaFriendly === true`).
  - **Right Column (`portal-job-inspector.tsx`):**
    - Job header + Circular/pill Match Score + **"Why You Match (Loop Alignment)"** bullets
    - **Live Dynamic Re-Stitch Preview Box:** Shows *Tailored Headline*, *Tailored Summary*, and *2–3 Before -> Re-Stitched Bullet Diffs* generated live for that exact `(BaseCV, SelectedLoop, Job)` via `restitchCvForJob()`!
    - **Drafted Screening Answers** preview (e.g., *"Why are you interested?"*, *"Do you require sponsorship?"*)
    - Primary sticky footer CTA: **`⚡ Auto-Tailor & Apply Now`** (immediately fires `applyOrApproveJob(job.id)` and shows emerald `"✓ Applied & Saved to Applied Tab"` confirmation badge + link to `/applications`).

---

### 4.7 Surface 6 — Tab 3: Applied Dashboard & Transparency Drawer (`/applications`) — Ticket `AP-10`

- **Top Switcher:** Toggle between **Pipeline Board** (`Needs 1-Click`, `Auto-Applied`, `Screening`, `Interview`, `Offer`) and **High-Density Table** (`applied-table.tsx`), plus filter by Role Loop & search by company.
- **Interactive Stage Controls:** Move any application card across stages (`Screening`, `Interview`, `Offer`, `Archived`) OR approve a `Needs 1-Click` card straight into `Auto-Applied`.
- **Slide-Over Transparency Drawer (`application-drawer.tsx`, supports `Escape` to close & accessible focus/labels):**
  - Clicking **any** application row or board card opens a sleek right/end-anchored drawer (`inset-block-0 end-0 border-s`) with 3 interactive tabs:
    1. **`CV Sent (Before vs. Re-Stitched)`**: Shows the tailored headline + summary + line-by-line side-by-side comparison (`Original Base CV Bullet` vs. `Re-Stitched Bullet Sent`) with highlighted JD keywords + `"✓ 100% Grounded in Base CV Fact"` provenance caption (no jargon!).
    2. **`Screening Answers Sent`**: Exact questions and answers submitted with timestamps.
    3. **`Interview Prep Cheat-Sheet`**: Tailored talking points tied to the exact achievements submitted on that tailored CV + `.txt`/`.docx` printable/download summary trigger.

---

### 4.8 Surface 7 — Tab 4: My Profiles & CVs (`/profiles`) & Tab 5: Settings (`/settings`) — Ticket `AP-10`

- **Tab 4 — My Profiles & CVs (`/profiles`):**
  - **Left/Top Panel (`base-cv-editor.tsx`):** Edit Master Base CV Headline, Summary, Skills tags (add/remove pill), and Real Quantified Experience Bullets across roles (adds/edits persist cleanly to `AutopilotWorkspaceState` and immediately update all downstream Role Loops & re-stitched CVs!).
  - **Right/Bottom Panel (`loop-studio-panel.tsx`):** Manage all Role Loops (edit Role Titles, Target Countries, Work Modes, Stretch Mode `Strict | Smart Re-Stitch | Pivot`, Autonomy Mode `Full Autopilot | Dream Hold | Copilot`, Dream Hold %, Daily Limit, Highlighted Skills) + **Live Loop Angle Preview** showing how the exact same Base CV emphasizes different strengths for Loop 1 vs Loop 2 vs Loop 3.
- **Tab 5 — Settings (`/settings`):**
  - **Card 1 (`autopilot-guardrails-card.tsx`):** Global Autopilot Master Toggle, Daily Application Cap slider (`1–30`), Dream-Role Review Threshold slider (`80–99%`), Pause on CAPTCHA/Login switch, Blocked Companies tag input (e.g. avoid current employer), **Auto-Tracking Forwarding Email** (`alex.r.8f2a@track.jobsautopilot.co` with 1-click Copy button), Plan Tier status (`Autopilot Pro · Active` / link to `/billing`), and `"Reset Workspace Demo Data"` utility button.
  - **Card 2 (`account-erasure-card.tsx`):** Preserves the full GDPR/PDPA/DPDP data export & `DELETE_MY_ACCOUNT` confirmation form wired to `POST /api/v1/privacy/purge` so privacy compliance and existing tests remain 100% intact.

---

## 5. Paint-by-Numbers Disjoint Parallel Tickets (`AP-01` through `AP-12`)

**Execution Rules for Every Low-Reasoning Burst Agent:**
1. Own ONLY the files listed under **Owned Files (Create / Edit)** for your ticket.
2. NEVER touch any file in **Off-Limits Files** or any other ticket's Owned Files.
3. Keep EVERY created/edited `.ts`, `.tsx`, `.css` source file **strictly `<= 240` raw lines** (hard repo limit is `300`), and EVERY function **`<= 35` lines** (hard ESLint limit is `40`). Split any larger component into helper sub-components in the same folder.
4. Put explicit TypeScript return types on EVERY exported function (`ReactElement`, `Promise<Response>`, `RestitchedCvPacket`, etc.) and NEVER use `any`.
5. Use ONLY logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`).
6. Run your ticket's **Exact Verification Command** before reporting completion. Never leave unfinished stubs or unresolved comments.

---

### Ticket `AP-01` — Core Autopilot Schemas & Safety Contracts (Wave A0 Gatekeeper)
- **Wave:** `Wave A0` (Must complete first before `AP-02`, `AP-03`, `AP-04`)
- **Depends On:** None
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/types/autopilot.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/types/index.ts` (append `export * from './autopilot';`)
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/autopilot-types.test.ts`
- **Off-Limits Files:** All existing `packages/core/src/types/{common,truth,jobs,country,tailoring,applications}.ts`, all `apps/*`, all `packages/db/*`.
- **Implementation Steps:**
  1. Copy Section 3.1 verbatim into `packages/core/src/types/autopilot.ts` (`<= 230` lines). Confirm zero Node built-ins (`node:*`) and zero `@ja/db` imports so `@ja/core/types` stays 100% browser-safe.
  2. Export `./autopilot` from `packages/core/src/types/index.ts`.
  3. Write `packages/core/__tests__/autopilot-types.test.ts` validating happy-path `AutopilotWorkspaceStateSchema.parse(...)`, invalid `dreamThreshold` (`< 75` or `> 99`) rejection, and invalid `dailyLimit` (`> 30`) rejection.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `AP-02` — Multi-Profile `profile_loops` Postgres Migration & RLS Tests (Wave A1)
- **Wave:** `Wave A1` (Parallel with `AP-03`)
- **Depends On:** `AP-01`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/migrations/0005_profile_loops.sql`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/src/schema/loops.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/src/schema/index.ts` (append `export * from './loops';`)
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/__tests__/schema-parity.test.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/db/__tests__/rls-isolation.test.ts`
- **Off-Limits Files:** Existing `0000_roles.sql`..`0004_export_guard.sql`, all existing schema files (`auth.ts`, `truth.ts`, `jobs.ts`, etc.), `apps/*`.
- **Implementation Steps:**
  1. Copy Section 3.2 SQL verbatim into `packages/db/migrations/0005_profile_loops.sql`. Keep 4-space column indentation cleanly matching `0002_core_tables.sql` so `extractSqlColumnsByTable()` parses all 18 columns cleanly.
  2. Create `packages/db/src/schema/loops.ts` (`<= 95` lines) using Drizzle `pgTable('profile_loops', { ... })`, referencing `users.id` and `workModeTypeEnum('work_modes').array()`, with exact SQL column names (`id`, `user_id`, `name`, `role_titles`, `target_countries`, `work_modes`, `min_salary_usd`, `currency`, `stretch_mode`, `autopilot_mode`, `dream_threshold`, `daily_limit`, `visa_sponsorship_needed`, `is_active`, `highlighted_skills`, `accent_angle`, `created_at`, `updated_at`) + typed `$type<StretchMode>()` / `$type<AutopilotMode>()` imported from `@ja/core/types`.
  3. Update `packages/db/__tests__/schema-parity.test.ts`: combine SQL from `0002_core_tables.sql` + `0005_profile_loops.sql`, expect `39` tables instead of `38`, and keep column parity checks across all 39 tables green.
  4. Update `packages/db/__tests__/rls-isolation.test.ts`: add a test verifying `0005_profile_loops.sql` contains `ALTER TABLE profile_loops ENABLE ROW LEVEL SECURITY;`, `ALTER TABLE profile_loops FORCE ROW LEVEL SECURITY;`, and `CREATE POLICY p_profile_loops_owner`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/db typecheck && pnpm --filter @ja/db lint && pnpm --filter @ja/db test && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `AP-03` — Pure Browser-Safe Dynamic CV Re-Stitcher & Multi-Loop Matcher (Wave A1)
- **Wave:** `Wave A1` (Parallel with `AP-02`)
- **Depends On:** `AP-01`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/restitcher.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/index.ts` (append `export * from './restitcher';`)
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/scoring/loop-matcher.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/scoring/index.ts` (append `export * from './loop-matcher';`)
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/restitcher.test.ts`
- **Off-Limits Files:** Existing `packages/core/src/tailoring/{diff,export,stages}.ts`, `packages/core/src/scoring/{filters,grades,rubric}.ts`, all `apps/*`, `packages/db/*`.
- **Implementation Steps:**
  1. In `packages/core/src/tailoring/restitcher.ts` (`<= 190` lines, every function `<= 35` lines), export:
     - `restitchCvForJob(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob): RestitchedCvPacket`:
       - Computes `matchedKeywords` as exact intersection (case-insensitive) of `baseCv.skills`, `loop.highlightedSkills`, and `job.requiredSkills` (NEVER invents skills absent from `baseCv.skills`!).
       - Generates `tailoredHeadline` blending `loop.name` + top 2 matched skills + `baseCv.headline`.
       - Generates `tailoredSummary` emphasizing `loop.accentAngle` and `job.company` domain using verified facts from `baseCv.summary`.
       - Ranks all `baseCv.experiences` bullets by keyword overlap against `job.requiredSkills` + `loop.highlightedSkills` and returns top 3 `RestitchedBulletDiff` items rewriting lead verbs/context for the target loop while keeping 100% of original metrics intact (`groundedFactLabel: "Grounded in Base CV · " + exp.company`).
       - Generates 3 `ScreeningQaItem` drafts (role fit narrative anchored to matched facts, salary band anchored to `loop.minSalaryUsd`, visa/work authorization stance anchored to `loop.visaSponsorshipNeeded`).
  2. In `packages/core/src/scoring/loop-matcher.ts` (`<= 120` lines), export:
     - `scoreJobAgainstLoop(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob): { score: number; reasons: string[] }` returning deterministic `0..100` match score and 3 concise consumer reasons (`"Matches Senior Backend Loop"`, `"7/8 required Go & Kubernetes skills verified"`, `"Supports Remote US & Global"`).
  3. Add unit tests in `packages/core/__tests__/restitcher.test.ts` verifying: (a) numbers/metrics from original bullets survive unchanged in `restitchedBullet`, (b) invented unowned skills never leak into `reorderedSkills`, (c) different loops (`Backend` vs `AI Platform`) produce distinct `tailoredHeadline` and bullet ordering from the exact same `baseCv`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `AP-04` — Rich Flagship Seed Dataset, Stateful Client Provider & BFF APIs (Wave A1)
- **Wave:** `Wave A1` (Runs right after `AP-01` & `AP-03`)
- **Depends On:** `AP-01`, `AP-03`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/seed-profile.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/seed-jobs.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/seed-state.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/engine-runner.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/autopilot-provider.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/autopilot/state/route.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/autopilot/run-cycle/route.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/autopilot/apply/route.ts`
- **Off-Limits Files:** All existing `apps/web/src/app/api/v1/privacy/purge/route.ts`, `apps/web/src/app/(marketing)/*`, `apps/web/src/components/*`.
- **Implementation Steps:**
  1. `seed-profile.ts` (`<= 170` LOC): Define realistic candidate **`Alex Rivera`** (`Principal Backend & AI Platform Engineer`, 7+ years across Stripe-scale payment pipelines, RAG orchestration, TypeScript/Next.js, 4 detailed past roles with quantified metrics, 18 real skills) + **3 flagship Role Loops**:
     - `loop-backend`: `"Senior Backend Engineer"` (`US, Global Remote`, `remote | hybrid`, `$160,000+`, `smart_restitch`, `full_autopilot`, `dailyLimit: 12`, `isActive: true`)
     - `loop-ai`: `"AI Platform Engineer"` (`UK, NL, SG, DE`, `remote | hybrid`, `$155,000+`, `smart_restitch`, `dream_review`, `dreamThreshold: 92`, `visaSponsorshipNeeded: true`, `isActive: true`)
     - `loop-founding`: `"Founding Full-Stack Engineer"` (`US, UK, SG, Remote`, `remote`, `$145,000+`, `stretch_pivot`, `full_autopilot`, `dailyLimit: 8`, `isActive: true`)
  2. `seed-jobs.ts` (`<= 220` LOC): Define **20 realistic global Portal Jobs** across Stripe (`96%` Dream Hold), Linear (`93%`), Raycast (`91%`), Vercel (`94%`), Anthropic (`95%` Workday/1-Click), Mistral Paris (`89%`, NL/EU Visa Friendly), Wise London (`90%`, UK Visa Friendly), Grab Singapore (`88%`, SG EP/Visa Friendly), Careem Dubai (`87%`, UAE), Razorpay Bengaluru (`86%`, IN), Canva Sydney (`89%`, AU Visa Friendly), Cloudflare (`91%`), Supabase (`94%`), Figma (`92%`), Datadog (`90%` Login Wall Hold), Retool (`87%`), PostHog (`92%`), Ashby (`90%`), Cohere (`93%`), ElevenLabs (`95%`).
  3. `seed-state.ts` (`<= 160` LOC): Combine Base CV + 3 Loops + 20 Jobs + 6 initial Applied records (`Auto-Applied`, `Needs 1-Click`, `Screening`, `Interview`) + 6 live `AutopilotActivityEvent` items + default `AutopilotGlobalSettings` (`masterAutopilotEnabled: true`, `dailyApplicationCap: 15`, `dreamRoleThreshold: 92`, `holdDreamRolesForReview: true`). Export `INITIAL_AUTOPILOT_STATE`.
  4. `engine-runner.ts` (`<= 180` LOC): Pure TypeScript cycle functions calling `restitchCvForJob()` and `scoreJobAgainstLoop()`:
     - `executeAutopilotBatch(state: AutopilotWorkspaceState): { nextState: AutopilotWorkspaceState; summary: { autoApplied: number; heldFor1Click: number } }` (processes up to 4 `discovered` jobs across active loops: `full_autopilot` + `directAutoApplySupported` + `!hasCaptchaOrLoginWall` -> `auto_applied`; `>=dreamThreshold` in `dream_review` OR `hasCaptchaOrLoginWall` OR `!directAutoApplySupported` -> `needs_1click`).
     - `applySingleJob(state: AutopilotWorkspaceState, jobId: string, via?: '1click_approved' | 'browser_companion'): AutopilotWorkspaceState`.
     - Notice: NEVER touch `@ja/db` or Node `fs`/`crypto` in `seed-*`, `engine-runner.ts`, or `autopilot-provider.tsx` so client components can safely bundle `autopilot-provider.tsx`!
  5. `autopilot-provider.tsx` (`<= 220` LOC): `'use client'` React Context provider managing `localStorage` (`ja_autopilot_v2_state`) persistence, syncing optional `/api/v1/autopilot/state` hydration, and exposing clean action methods + `cycleBannerMessage` toast feedback. Export `AutopilotProvider` and `useAutopilot()`.
  6. Implement the 3 Next.js Route Handlers (`/state`, `/run-cycle`, `/apply`) using Zod validation (`AutopilotWorkspaceStateSchema.safeParse`) + `Response.json({ ok: true, ... }, { status: 200 })` (zero `500` crashes offline).
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

---

### Wave B — 6 Concurrent Frontend Burst Agents (100% Disjoint Ownership!)

> Launch `AP-05`, `AP-06`, `AP-07`, `AP-08`, `AP-09`, and `AP-10` **in parallel right after `AP-04` completes**. They own 100% disjoint directories and zero shared edits.

#### Ticket `AP-05` — Root Typography, Theme Bootstrap & Silicon Valley Marketing Page (`/`)
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/layout.tsx`
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(marketing)/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/marketing-navbar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/hero-autopilot.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/live-pipeline-demo.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/bento-capabilities.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/pricing-section.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/marketing-footer.tsx`
- **Off-Limits Files:** `apps/web/src/app/(marketing)/tools/**`, `apps/web/src/components/lead-magnets/*`, `apps/web/src/app/(app)/**`, `apps/web/src/app/globals.css`.
- **Implementation Steps:**
  1. Update `apps/web/src/app/layout.tsx`: update `metadata.title` to `'JobsAutopilot — Put Your Global Job Hunt on Autopilot'` and consumer description (ZERO `"Truth-First"`, ZERO `"ledger"`). Default `<html lang={locale} dir={dir} data-theme="dark" ...>` so dark Obsidian renders crisply out of the box and can be toggled to `light` by UI controls. Keep all 4 Google fonts (`Geist`, `Newsreader`, `JetBrains_Mono`, `IBM_Plex_Sans_Arabic`) loaded so no CSS variable breaks.
  2. Build all 6 sub-components cleanly (`<= 190` lines each, zero `font-serif`, 100% logical Tailwind utilities):
     - `marketing-navbar.tsx`: Sticky `backdrop-blur` glass bar (`JobsAutopilot`, anchor links `#how-it-works`, `#demo`, `#pricing`, Dark/Light toggle button, `"Open Workspace"` -> `/autopilot`, `"Start Free"` -> `/onboarding`).
     - `hero-autopilot.tsx`: Badge `"● Hybrid AI Autopilot · Multi-Region"`, massive geometric `h1` `"Upload your CV once. Put your entire job hunt on Autopilot."`, crisp subcopy explaining Multi-Profile Role Loops + Dynamic CV Re-Stitching + 24/7 Auto-Apply + Dream Hold, plus 2 CTAs (`"⚡ Launch My Autopilot"` -> `/onboarding` and `"Explore Live Workspace"` -> `/autopilot`).
     - `live-pipeline-demo.tsx`: Client interactive 3-column simulator (`'use client'`). User clicks between **3 Role Loop pills** (`Loop 01: Senior Backend · US & Remote`, `Loop 02: AI Platform · UK / EU / SG`, `Loop 03: Founding Engineer · Global Remote`) -> Column 3 dynamically switches the highlighted re-stitched bullets (`Before` vs `Re-Stitched`), tailored headline, and live Auto-Applied status rows (`Linear 93% Auto-Applied`, `Stripe 96% Held for 1-Click`, etc.).
     - `bento-capabilities.tsx`: 4 sleek bento cards (*Multi-Profile Role Loops*, *Dynamic Per-Job Re-Stitching (0% Hallucinated)*, *24/7 Hybrid Autopilot + Dream Holds*, *Silent Ghost Filter & Visa Tagging*).
     - `pricing-section.tsx`: 3 crisp cards (*Free Explorer $0*, *Autopilot Pro $29/mo — Popular*, *Sprint Pass $79 / 90d*) linking to `/onboarding` or `/billing`.
     - `marketing-footer.tsx`: Place `/tools/visa-checker`, `/tools/ghost-check`, `/tools/cv-lint`, `/tools/linkedin-audit` cleanly inside a footer column titled `"Free Career Utilities"`.
  3. Compose `(marketing)/page.tsx` cleanly (`<= 60` lines) from the 6 sections.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-06` — 5-Tab App Shell, Command Topbar & Legacy Route Redirects
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/layout.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/app-sidebar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/app-topbar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/theme-toggle.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/new-loop-modal.tsx`
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/today/page.tsx` (clean `redirect('/autopilot')`)
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/queue/page.tsx` (clean `redirect('/jobs')`)
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/tracker/page.tsx` (clean `redirect('/applications')`)
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/ledger/page.tsx` (clean `redirect('/profiles')`)
- **Off-Limits Files:** All `components/{onboarding,queue,tracker,truth-ledger,tailor}/*`, `(app)/autopilot/**`, `(app)/jobs/**`, `(app)/applications/**`, `(app)/profiles/**`, `(app)/settings/**`, `(app)/onboarding/**`.
- **Implementation Steps:**
  1. Wrap `(app)/layout.tsx` children inside `<AutopilotProvider>` and render `<AppSidebar />`, `<AppTopbar />`, `#main-content` skip link, and 5-tab mobile bottom nav. **Zero** `"Archival Ledger"` or `"Fabrication Gate"` strings!
  2. `app-sidebar.tsx` (`<= 140` LOC): Renders **exactly 5 links**:
     - `Autopilot` (`/autopilot`, active pulse dot + active loops badge)
     - `Jobs Portal` (`/jobs`, open matches count badge)
     - `Applied` (`/applications`, total applied + action hold badge)
     - `My Profiles & CVs` (`/profiles`)
     - `Settings` (`/settings`)
     Plus a clean `"Run Setup Wizard"` link to `/onboarding` at the bottom of the rail. Use `usePathname()` active highlighting (`bg-cobalt-tint text-cobalt border-s-2 border-cobalt`).
  3. `app-topbar.tsx` (`<= 150` LOC): Renders clickable Master `● Autopilot ON / Paused` toggle button, `"⚡ Run Autopilot Cycle"` button calling `runAutopilotCycle()` with inline live toast summary pill, `"+ New Loop"` button opening `new-loop-modal.tsx`, and `<ThemeToggle />`.
  4. `new-loop-modal.tsx` (`<= 160` LOC): Accessible `<dialog role="dialog" aria-modal="true">` modal with Escape close letting users create a brand new Role Loop (`Name`, `Role Titles`, `Countries`, `Stretch Mode`, `Autopilot Mode`, `Min Salary`) from anywhere in the workspace.
  5. Replace `/today`, `/queue`, `/tracker`, `/ledger` `page.tsx` files with 6-line Next.js `redirect(...)` helpers (`never` returning `null`).
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-07` — 2-Minute Multi-Profile Onboarding Wizard (`/onboarding`)
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/onboarding/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/onboarding-wizard.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-cv-upload.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-role-loops.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-regions-comp.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-autonomy-launch.tsx`
- **Off-Limits Files:** NEVER edit or delete `apps/web/src/components/onboarding/fact-deck.tsx` or `apps/web/__tests__/onboarding/fact-deck.test.tsx`.
- **Implementation Steps:**
  1. `onboarding-wizard.tsx` (`<= 170` LOC): Clean 4-step progress bar (`1. Base CV`, `2. Role Loops`, `3. Regions & Comp`, `4. Launch Autopilot`), keyboard-friendly Next/Back controls, calling `completeOnboarding(...)` and `router.push('/autopilot')` on final submit.
  2. `step-cv-upload.tsx` (`<= 150` LOC): File upload dropzone accepting `.pdf` / `.docx` (reads filename cleanly without server failure) + `"⚡ Load Sample Senior CV (Alex Rivera)"` instant button + editable Headline/Summary/Skills preview card.
  3. `step-role-loops.tsx` (`<= 160` LOC): Displays 3 AI-suggested Role Profile Loops with toggles (`Active / Off`), inline role title tags editor, `StretchMode` selector (`Strict Match | Smart Re-Stitch | Pivot Stretch`), plus `"Add Custom Loop"` inline form.
  4. `step-regions-comp.tsx` (`<= 150` LOC): Multi-select chips for Countries (`US`, `UK`, `NL`, `DE`, `SG`, `UAE`, `IN`, `AU`, `Remote`), Work Modes (`Remote`, `Hybrid`, `On-Site`), Minimum Annual Salary number input (`USD`), and 1 clean toggle `"Prioritize visa-sponsoring employers when needed"`.
  5. `step-autonomy-launch.tsx` (`<= 140` LOC): Interactive radio cards for **`Hybrid Autopilot (Recommended — Auto-apply 24/7, Hold 92%+ Dream Roles)`**, **`Full Autopilot`**, and **`Copilot Only`**, plus a crisp launch summary (`"3 Active Loops · Global Remote + US/UK/SG · Daily Cap 15"`) and `"⚡ Save & Start My Autopilot"` CTA.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/onboarding/fact-deck.test.tsx && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-08` — Tab 1: Autopilot Command Center (`/autopilot`)
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/autopilot/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/autopilot-dashboard.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/autopilot-kpi-strip.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/active-loops-grid.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/loop-card.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/live-activity-stream.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/autopilot/action-hold-tray.tsx`
- **Off-Limits Files:** Existing `(app)/*`, `components/shell/*`, `components/jobs-portal/*`, `components/applied/*`.
- **Implementation Steps:**
  1. `autopilot-kpi-strip.tsx` (`<= 90` LOC): 5 crisp Bento metric cards (`Active Role Loops`, `Jobs Matched`, `CVs Re-Stitched`, `Auto-Applied`, `Replies / Screens`) computed live from `useAutopilot().state`.
  2. `loop-card.tsx` + `active-loops-grid.tsx` (`<= 160` LOC each): Each Role Loop card displays glowing status dot (`● ON` emerald / `Paused`), target countries & salary floor, role angle summary (`accentAngle`), quick Autonomy mode switcher (`Full Autopilot` | `Dream 92%+` | `Copilot`), `Pause/Resume` button, `Run Loop Now` button, and links to `/profiles` to tune bullets.
  3. `action-hold-tray.tsx` (`<= 160` LOC): Lists all applications currently in `needs_1click` (92%+ Dream-Role holds, CAPTCHA/login pauses, Workday portals) with clear reason badge (`Dream Role 96%`, `Captcha / Login Pause`), snippet of the re-stitched bullet, **`"⚡ Approve & Auto-Send"`** button calling `applyOrApproveJob(...)`, and `"Inspect in Applied ->"` link.
  4. `live-activity-stream.tsx` (`<= 130` LOC): Real-time chronological timeline showing discoveries, CV re-stitches, auto-submissions, dream holds, and recruiter replies with color-coded event pills.
  5. Wire `/autopilot/page.tsx` cleanly to `<AutopilotDashboard />`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-09` — Tab 2: Jobs Portal & Live Dynamic Re-Stitch Inspector (`/jobs`)
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/jobs/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/jobs-portal-view.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/portal-filter-bar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/portal-job-card.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/portal-job-inspector.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/import-job-modal.tsx`
- **Off-Limits Files:** NEVER edit `apps/web/src/components/queue/*` or `apps/web/__tests__/queue/*`!
- **Implementation Steps:**
  1. `portal-filter-bar.tsx` (`<= 160` LOC): Search input, Role Loop dropdown/pills, Country code pills (`All`, `US`, `UK`, `NL`, `DE`, `SG`, `UAE`, `IN`, `AU`, `Remote`), checkboxes for `"Direct Auto-Apply Ready"` and `"Visa Friendly"`, and **`"+ Paste Job URL"`** button opening `import-job-modal.tsx`.
  2. `portal-job-card.tsx` (`<= 110` LOC): Sleek consumer card with Company, Title, Location, Salary, Match `%` pill, matched Loop name, `"⚡ Auto-Apply Ready"` / `"🔒 Portal 1-Click"`, `"✓ Verified Active"`, and `"✓ Visa Friendly"` badges.
  3. `portal-job-inspector.tsx` (`<= 220` LOC): Live split-pane detail panel. Computes `restitchCvForJob(state.baseCv, activeLoop, selectedJob)` on the fly! Renders:
     - Loop Match Breakdown (`Why You Match`)
     - **Live Re-Stitched CV Preview** (`Tailored Headline`, `Tailored Summary`, and expandable/visible `Original Bullet -> Re-Stitched Bullet` diff cards + matched keyword chips)
     - **Drafted Screening Answers** preview
     - Sticky bottom CTA **`"⚡ Auto-Tailor & Apply Now"`** (switches cleanly to `"✓ Applied — View in Applied Tab"` once sent).
  4. `import-job-modal.tsx` (`<= 150` LOC): Accessible modal accepting `Job URL`, `Role Title`, `Company`, `Location`, `Target Loop`, and `JD Snippet` -> calls `importCustomJob(...)` -> selects new job immediately in inspector!
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/queue/ && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-10` — Tabs 3, 4 & 5: Applied Transparency, Profiles Studio & Settings
- **Wave:** `Wave B` (Parallel)
- **Depends On:** `AP-04`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/applications/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/applied-view.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/applied-board.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/applied-table.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/application-drawer.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/profiles/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/profiles/profiles-studio.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/profiles/base-cv-editor.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/profiles/loop-studio-panel.tsx`
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/settings/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/settings/autopilot-guardrails-card.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/settings/account-erasure-card.tsx`
- **Off-Limits Files:** NEVER edit `apps/web/src/components/tracker/*`, `apps/web/src/components/truth-ledger/*`, `apps/web/src/app/api/v1/privacy/purge/route.ts`, or `apps/web/__tests__/{tracker,orgs-admin}/*`.
- **Implementation Steps:**
  1. **`/applications` (`applied/*`, each `<= 190` LOC):**
     - `applied-view.tsx`: Board vs Table switcher + Loop filter pills + search + click any item to open `application-drawer.tsx`.
     - `applied-board.tsx`: 5 columns (`Needs 1-Click`, `Auto-Applied`, `Screening`, `Interview`, `Offer`) with stage move select controls & 1-click `"Approve & Send"` for `Needs 1-Click`.
     - `application-drawer.tsx`: Accessible slide-over dialog (`inset-block-0 end-0`, closes on `Escape`) with **3 interactive tabs**: `CV Sent (Before vs Re-Stitched)` | `Screening Q&A Sent` | `Interview Prep`, plus a working client `.txt/.doc` summary download button (`Blob` download of the tailored packet).
  2. **`/profiles` (`profiles/*`, each `<= 180` LOC):**
     - `base-cv-editor.tsx`: Edit Headline, Summary, add/remove Skills chips, edit existing Experience bullets or add new verified achievement bullets to any job entry -> calls `updateBaseCv(...)`.
     - `loop-studio-panel.tsx`: Select any Role Loop -> edit Name, Role Titles, Target Countries, Work Modes, Stretch Mode, Autonomy Mode, Dream Hold %, Daily Limit, Accent Angle, and Highlighted Skills -> shows live **Role Loop Re-Stitch Preview** using `restitchCvForJob()`.
  3. **`/settings` (`settings/*`, each `<= 160` LOC):**
     - `autopilot-guardrails-card.tsx`: Master Autopilot switch, Daily Application Cap slider (`1–30`), Dream Hold % threshold, Blocked Companies add/remove tags, Auto-Tracking Forwarding Email copy button, Plan card (`/billing` link), `"Reset Demo Workspace"` button.
     - `account-erasure-card.tsx`: Exact GDPR/PDPA/DPDP erasure form posting `{ email, confirm }` (`DELETE_MY_ACCOUNT`) to `/api/v1/privacy/purge`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/tracker/ apps/web/__tests__/orgs-admin/ && node infra/scripts/check-invariants.mjs
  ```

---

### Wave C — Extension Companion & Full Integration / Build Gate

#### Ticket `AP-11` — Extension Hybrid Autopilot Companion (Wave C1)
- **Wave:** `Wave C1`
- **Depends On:** Wave B (`AP-05`..`AP-10`)
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/lib/autopilot-companion.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/ui/autopilot-hud-banner.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/__tests__/autopilot-companion.test.ts`
- **Off-Limits Files:** Existing `apps/extension/__tests__/zero-submit.test.ts`, `apply-gate.test.ts`, and existing adapters (do NOT add any `.click(`, `.submit(`, or `requestSubmit(` calls anywhere in `apps/extension/`!).
- **Implementation Steps:**
  1. `autopilot-companion.ts` (`<= 140` LOC): Pure helper classifying visible browser page ATS signals into `'ready_quick_fill' | 'pause_captcha_or_login' | 'pause_eeo_attestation' | 'dream_role_confirm'` given the active `ProfileLoop` + `RestitchedCvPacket`, and preparing safe non-submit field value maps (ignoring hidden/honeypot inputs). **Zero `.click(`, `.submit(`, `requestSubmit(`. Zero LinkedIn or Singpass URLs.**
  2. `autopilot-hud-banner.ts` (`<= 110` LOC): Generates clean Shadow DOM status text for `"Active Role Loop · Ready to Quick-Fill"` vs `"Paused cleanly — please complete CAPTCHA/review and click Submit yourself"`.
  3. `autopilot-companion.test.ts`: Tests CAPTCHA detection -> `'pause_captcha_or_login'`, EEO attestation -> `'pause_eeo_attestation'`, `>=92%` Dream Hold -> `'dream_role_confirm'`, and standard Greenhouse/Lever field preparation -> `'ready_quick_fill'`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/extension typecheck && pnpm --filter @ja/extension lint && pnpm --filter @ja/extension test && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `AP-12` — Autopilot v2 Integration Tests, A11y/RTL Audit & Full Monorepo Gate (Wave C2)
- **Wave:** `Wave C2` (Final Verification Gate)
- **Depends On:** `AP-11`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/autopilot-v2/marketing-landing.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/autopilot-v2/autopilot-command.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/autopilot-v2/jobs-portal.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/autopilot-v2/applied-drawer.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/autopilot-v2/onboarding-v2.test.tsx`
- **Off-Limits Files:** Do not modify production app code unless fixing an audit failure discovered by tests (prefer clean targeted fixes inside the failing component while keeping all existing tests green).
- **Implementation Steps:**
  1. Write unit/integration tests across all 5 v2 surfaces checking:
     - **Zero Banned Jargon Assertion:** Render `/` and `/autopilot` and assert rendered text does NOT contain `"Truth Ledger"`, `"Build Truth Ledger"`, `"8 Country Packs"`, `"Human Submit Gate"`, or `"Fabrication Gate"`.
     - **Interactive Pipeline Simulator (`/`):** Clicking Loop 2 pill updates displayed re-stitched CV headline/bullets.
     - **5-Tab Shell & Autopilot Runner (`/autopilot`):** Renders all 5 plain-English tabs, toggles Master Autopilot, and clicking `"⚡ Run Autopilot Cycle"` increments `Auto-Applied` / prepends new live activity items.
     - **Jobs Portal Live Re-Stitch (`/jobs`):** Selecting a job shows tailored headline + `"Before -> Re-Stitched"` diff + clicking `"⚡ Auto-Tailor & Apply Now"` transitions job to applied state.
     - **Applied Transparency Drawer (`/applications`):** Clicking a job opens drawer tabs (`CV Sent`, `Screening Q&A Sent`, `Interview Prep`), pressing `Escape` closes it.
     - **WCAG 2.2 AA (`vitest-axe`) + RTL (`dir="rtl"`):** Assert zero `axe` violations across rendered components.
  2. Run the full monorepo verification suite and production Next.js build.
- **Verification Command:**
  ```bash
  node infra/scripts/check-invariants.mjs && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build
  ```

---

## 6. Copy-Paste Master Prompts for Your Parallel BURST Dev Agents

### 6.1 Universal System Instructions (Paste Into Every Burst Agent)
```text
You are executing a single assigned ticket from Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md inside /Users/vishnuvardhanmedara/jobsautopilot.co.
First read CLAUDE.md and your exact Ticket section in Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md.
STRICT RULES:
1. Edit/Create ONLY the files listed in your ticket's Owned Files section. Never touch Off-Limits Files.
2. Keep every created/edited code file <= 240 raw lines and every function <= 35 lines (hard limits: 300 lines/file, 40 lines/fn). Split into sub-components cleanly.
3. Use TypeScript strict mode, explicit return types on every exported function, zero `any`.
4. Use ONLY 100% logical Tailwind classes (ms-*, me-*, ps-*, pe-*, start-*, end-*, border-s, border-e, text-start, text-end). Zero physical left/right utilities.
5. Never use font-serif or banned jargon (Truth Ledger, Human Submit Gate, 8 Country Packs, Fabrication Gate, CEFR) on new v2 UI.
6. Run your ticket's exact Verification Command and confirm 0 errors before finishing.
```

### 6.2 Wave Launch Order (Copy-Paste Dispatch Prompts)

- **Step 1 — Run Single Gatekeeper Agent (`AP-01`):**
  - Prompt: `"Execute Ticket AP-01 from Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md. Follow every Owned Files rule and run its Verification Command cleanly."`
- **Step 2 — Launch 2 Parallel Agents (`AP-02` & `AP-03`):**
  - Agent 1: `"Execute Ticket AP-02 from Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md cleanly and verify packages/db parity & RLS tests."`
  - Agent 2: `"Execute Ticket AP-03 from Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md cleanly and verify @ja/core restitcher tests."`
- **Step 3 — Run Seed & BFF Agent (`AP-04`):**
  - Prompt: `"Execute Ticket AP-04 from Docs/MASTER_BLUEPRINT/05-AUTOPILOT-V2-BURST-SPEC.md cleanly and verify @ja/web typecheck + lint + check-invariants."`
- **Step 4 — Launch ALL 6 Frontend Agents in Parallel (`AP-05`, `AP-06`, `AP-07`, `AP-08`, `AP-09`, `AP-10`):**
  - Dispatch 6 parallel workers, one ticket ID each (`Execute Ticket AP-05...`, `Execute Ticket AP-06...`, `AP-07`, `AP-08`, `AP-09`, `AP-10`). Because all 6 write to disjoint folders, there will be zero merge conflicts.
- **Step 5 — Run Extension (`AP-11`) then Final Full-Repo Gate (`AP-12`):**
  - Prompt `AP-11`, then `AP-12`, ensuring `node infra/scripts/check-invariants.mjs && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build` exits `0`.
