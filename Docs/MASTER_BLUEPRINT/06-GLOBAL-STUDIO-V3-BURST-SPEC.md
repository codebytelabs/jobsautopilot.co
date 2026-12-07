# JobsAutopilot v3 — Global Career Studio, Multi-Standard CV Engine & Audit-Hardened Master Spec

> **Document ID:** `06-GLOBAL-STUDIO-V3-BURST-SPEC.md`  
> **Status:** `ACTIVE SUPERSEDING MASTER SPECIFICATION & BURST PLAYBOOK (v3.0)`  
> **Audience:** Low-Reasoning Parallel Burst Dev Agents (`GS-01`..`GS-14`), PMO Orchestrator & Product Leadership  
> **Skill Gates Applied:** `[Skill: premium-ui → SaaS product + Web landing]` · `[Skill: sequential-thinking-workflow]` · `[Skill: to-tickets]`  
> **Golden Rule for Burst Agents:** Execute your assigned ticket (`GS-01`..`GS-14`) **verbatim**. Every type signature, regex rule, file split (`<= 240` lines/file, `<= 35` lines/function), UI layout, global locale mapping, and verification command is pre-solved here so you can build cleanly without improvising, truncating, or breaking existing tests.

---

## 1. Executive Synthesis: From Prototype v2 to Best-in-Class Global Career Studio (v3)

### 1.1 Product Thesis & Why v3 Wins Globally

Job seekers worldwide want one seamless superpower: **upload one Base CV (or fill a quick profile), describe in plain language what roles, locations, skills, and career angles they want, and let an intelligent engine expand their reach across adjacent job profiles, pull live global opportunities, retailor their CV & outreach to exact regional hiring standards without inventing a single fact, and drive rapid 1-click applications.**

Consolidating `Docs/enhancements-Dec5/Ideas.md`, community consensus across `r/EngineeringResumes`, `r/resumes`, `r/UKJobs`, `r/cscareerquestionsEU`, `r/developersIndia`, `r/dubai`, X hiring threads, competitor teardowns (`AIApply.co`, `Jobright.ai`, `Simplify.jobs`, `Teal`, `Huntr`, `Rezi`, `LoopCV`), and the line-by-line external security/code audit, **JobsAutopilot v3** delivers four major breakthroughs:

1. **100% Honest, Audit-Hardened Core (5 of 5 External Audit P0s Closed):**
   - **No Fake "Auto-Applied" Lies (`P0-1`):** Public ATS submission endpoints require employer-owned API credentials; datacenter headless bots get candidates shadow-banned by Cloudflare Turnstile and DataDome. JobsAutopilot v3 replaces fake `"Auto-applied 24/7"` state flips with **honest, high-velocity workflow states**: **`Packet Prepared` -> `1-Click Quick-Fill` (via Chrome Companion + Official Form) -> `Submitted`**.
   - **Bulletproof Fact-Lock Verifier (`P0-2` & `P0-3`):** Closes all 6 adversarial bypasses found in `verify_bullet` (`5` matching `15`, `40%` matching `140%`, `<3`-char tech tokens `Go`/`AI`/`R`/`C#` skipped, `Java` matching `JavaScript`, and `"led"` in stop-words allowing `"Contributed"` -> `"Led"` scope inflation), backed by a real **160-case adversarial + faithful evaluation dataset** (`0.0%` fabrication leak rate).
   - **Zero Scope Inflation or Bracket Tags in Bullets (`P0-4`):** Removes canned verb swaps (`Architected`/`Spearheaded`) and removes ugly ` [Loop Name: Skill]` suffixes from inside CV text. Every tailored bullet preserves the user's true leadership scope and passes deterministic fact verification before display or export.
   - **Server-Verified Admin Security (`P0-5`):** Eliminates client header trust (`x-ja-platform-role`) across `/api/v1/admin/*` and connects `/api/v1/admin/kill-switch` to real in-process/DB runtime state consumed by `/api/v1/extension/config`.

2. **Truly Borderless Global Platform (Zero 8-Country Artificial Walls):**
   - **Front-Stage UI:** Replaces hardcoded 8-country chip arrays (`US, UK, NL, DE, SG, UAE, IN, AU`) with a **Universal ISO-3166 Searchable Country, Macro-Region & Custom City Picker** (`249` countries/territories + `Worldwide Remote`, `Europe / EEA`, `North America`, `LATAM`, `Middle East / GCC`, `Africa`, `South & SE Asia`, `East Asia`, `Oceania` + custom city tags) and **32+ ISO-4217 Currencies**. Every candidate from Toronto, São Paulo, Warsaw, Lagos, Tokyo, Dublin, Riyadh, Jakarta, Stockholm, or Nairobi is a first-class user.
   - **Internal Locale Mechanics:** Under the hood, `resolveCvArchetype()` maps any of the 249 ISO countries (or freeform location) to **8 Canonical Regional CV Archetypes** (`americas_letter`, `uk_commonwealth_a4`, `eu_dach_a4`, `eu_nordic_benelux_a4`, `mena_gcc_a4`, `apac_metrics_a4`, `oceania_a4`, `global_universal_a4`) governing paper size (`Letter` vs `A4`), target page count, section sequence, date format, spelling (`en-US` vs `en-GB`), and optional header metadata — always user-overridable in 1 click.

3. **Community-Consensus Downloadable Multi-Standard CV Engine:**
   - Ships downloadable templates (`packages/country-packs/templates/community/*`) and a real multi-format compiler (`cv-compiler.ts`) producing:
     - **Print-Perfect Regional PDF** (via dedicated `@page { size: letter | A4 }` print frame + RenderCV/Typst engine path, with auto font/density fitting to prevent 3-line orphan page spills),
     - **Editable Microsoft Word (`.docx`)** via `dolanmiu/docx` respecting regional paper size and section order,
     - **Compilable Overleaf / `pdflatex` Source (`.tex`)** based on the `r/EngineeringResumes` Sourabh Bajaj / Jake's single-column gold standard,
     - **Clean Markdown (`.md`) & JSON Resume (`.json`)**,
     - **Verified Round-Trip ATS Parse & Page-Fit Score** (deterministic check of reading order, contact headers, date uniformity, regional PII rules, and page budget).

4. **Silicon Valley Giant-Level UX Flow (`Hero -> Open-Ended Onboarding -> Live Streaming Telemetry -> Spatial 3-Pane Studio`):**
   - **Landing Page (`/`):** Split Hero with **Instant CV Dropzone + Global Location Selector** on the start side and a **Live Morphing Paper CV Preview** on the end side, plus an **Interactive Global CV Standards & Template Download Explorer** where anyone can inspect and download regional starter formats immediately.
   - **Conversational + Guided Onboarding (`/onboarding`):** Combines CV upload (or manual quick form) with **open-ended natural-language questions** (*"Tell us what roles, places, skills, remote setup, or career pivot you're aiming for..."*), followed by a **4-second Linear-style streaming telemetry screen** that drops the user directly into the **Spatial 3-Pane Studio**.
   - **Spatial 3-Pane Studio (`/studio`):**
     - **Pane 1 (Start — Job Profiles & Auto-Suggested Adjacent Tracks):** If a user enters only 1 job profile, the engine automatically generates **3–4 high-fit Suggested Adjacent Job Profiles** with live match counts. Clicking any profile updates Pane 2 and Pane 3 in `<50ms`.
     - **Pane 2 (Center — Suitability Job Feed & Verified Skill Bridge):** Ranked live postings from **24+ global company boards across 5 ATS platforms** + missing-keyword bridge (*"Confirm & add to Base CV if you have real experience"*) + 1-click Quick-Fill & Official Apply.
     - **Pane 3 (End — Tangible Paper CV, Cover Letter & Answer Vault Studio):** Crisp white paper sheet dynamically re-typesetting the user's real CV across regional standards & visual themes, paired with a **1-Click Grounded Cover Letter & Recruiter Cold Note Drafter** and a reusable **Application Answer Vault**. Supports an optional `NEXT_PUBLIC_GUEST_PEEK_GATE` frosted-glass preview mode when conversion gating is enabled at Beta.

---

### 1.2 Complete Best-in-Class Feature Matrix (Nothing Essential Missed)

| Capability | Competitors (`AIApply` / `Jobright` / `Teal` / `Simplify`) | JobsAutopilot v3 Implementation | Ticket(s) |
| :--- | :--- | :--- | :--- |
| **Borderless Global Reach** | Usually US-only or 5 hardcoded countries | All **249 ISO countries**, 10 Macro-Regions, custom cities, `"Worldwide"`, **32+ currencies** | `GS-01`, `GS-07`, `GS-12` |
| **Open-Ended Career Discovery** | Rigid dropdowns only | Natural-language career intent box + CV upload + manual form fallback | `GS-03`, `GS-09` |
| **Adjacent Job Profile Expansion** | User must manually invent titles | 1 profile auto-expands into **1 Primary + 3–4 Suggested Adjacent Profiles** with live match counts | `GS-03`, `GS-09`, `GS-10` |
| **Spatial 3-Pane Zero-Reload Studio** | Separate disconnected tabs/modals | `<50ms` reactive `Profiles <-> Suitability Jobs <-> Live Paper CV & Outreach` | `GS-10`, `GS-11` |
| **Regional CV Standards & Downloads** | Generic Canva/HTML templates | 8 global archetypes × 3 ATS-safe themes; real **PDF, `.docx`, `.tex` (Jake's), `.md`, `.json`** downloads + blank starter downloads | `GS-05`, `GS-08`, `GS-11` |
| **Zero-Hallucination Fact Lock** | LLMs silently invent skills/metrics | Whole-number + whole-token + **5-rung Verb Scope Ladder** verifier (`160` eval cases, `0.0%` leak) | `GS-02`, `GS-03`, `GS-14` |
| **ATS Keyword Gap & Skill Bridge** | Suggests stuffing unverified buzzwords | Highlights missing JD skills & offers **1-Click Confirm Real Skill** into Base CV | `GS-03`, `GS-10` |
| **Cover Letter & Cold Recruiter Note** | Verbose AI clichés ("I am thrilled...") | Concise 3-paragraph grounded cover letter + 70-word hiring-manager DM/email | `GS-03`, `GS-11` |
| **Application Answer Vault** | Re-asks same screening Qs every time | Persistent user vault (work rights by region, notice period, comp, links, custom Q&A) | `GS-01`, `GS-06`, `GS-11`, `GS-13` |
| **Live Global Job Feed + URL Import** | Stale scraped boards or LinkedIn bans | **24+ live global boards** (`Greenhouse`, `Lever US/EU`, `Ashby`, `SmartRecruiters`, `Recruitee`) + safe URL auto-fill | `GS-06` |
| **1-Click Browser Quick-Fill Bridge** | Dangerous headless bots or pure manual copy | `window.postMessage` packet bridge into MV3 Chrome Companion (fills fields, human clicks Submit) | `GS-06`, `GS-13` |
| **Application CRM & Follow-Up Nudges** | Static spreadsheet | Board + Table + Sent CV diff + `.docx` export + Follow-Up Due badges + STAR interview prep | `GS-12` |

---

### 1.3 Vetted Permissive OSS Stack Alignment

Every OSS building block recommended in `Ideas.md` is reconciled against `CLAUDE.md` Section 3 (strictly **MIT / Apache-2.0 / ISC / BSD**, zero `AGPL-3.0`):

1. **Base CV Ingestion:** `unjs/unpdf` (MIT) + `mwilliamson/mammoth.js` (BSD-2) fast path in Next.js/Node + `jsvine/pdfplumber` (MIT) & `docling-project/docling` (MIT) in `services/engine` for complex multi-column/OCR CVs. *(Note: `xitanggg/open-resume` remains **BANNED** due to `AGPL-3.0`; our ATS Readability & Round-Trip Verifier in `GS-05` is clean-room MIT TypeScript).*
2. **Structured Canonical Schema:** Extended JSON Resume + `@ja/core/types` Zod schemas (`zod`, MIT).
3. **Multi-Format CV Compilation:**
   - **Word (`.docx`):** `dolanmiu/docx` (MIT, already installed in `@ja/core`).
   - **LaTeX (`.tex`):** Clean-room Jake's / Sourabh Bajaj (`sb2nov/resume`, MIT inspiration) single-column `.tex` generator in `@ja/core/tailoring/cv-compiler.ts`.
   - **Print HTML / PDF:** Zero-dependency `@page` CSS print compiler + existing `rendercv/rendercv` (MIT) + `typst/typst` (Apache-2.0) sandbox in `services/rendercv-sandbox`.

---

## 2. Architecture, Retailoring Pipeline & Parallel Burst DAG

### 2.1 End-to-End Global Retailoring & 3-Pane Studio Pipeline

```mermaid
flowchart LR
  A["1. Upload CV or Quick Form + Open-Ended Career Prompt"] --> B["2. Canonical Master Profile + Answer Vault"]
  B --> C["3. Role Expander: 1 Primary + 3-4 Suggested Adjacent Profiles"]
  C --> D["4. Global 24-Board ATS Discovery + Skill-Bridge Scorer"]
  D --> E["5. Universal Locale Resolver (249 ISO Countries -> 8 CV Archetypes)"]
  E --> F["6. Scope-Safe Re-Stitcher + Cover/Outreach Drafter"]
  F --> G{"7. Fact-Lock Verifier (Numbers, Tokens, Verb Scope Rung)"}
  G -->|"Pass (0% Fabrication)"| H["8. Live 3-Pane Studio: Paper CV + PDF / DOCX / TEX + Extension Quick-Fill"]
  G -->|"Violation Detected"| I["Fallback to Verbatim Base CV Bullet"]
  I --> H
```

### 2.2 Parallel Burst Agent Execution DAG (`GS-01` through `GS-14`)

```mermaid
flowchart TD
  GS01["Wave A0 Gatekeeper: GS-01 v3 Types, Answer Vault & Global 249-Country Atlas"] --> GS02["Wave A1: GS-02 Python + TS Fact-Lock Verifier & 160-Case Eval"]
  GS01 --> GS03["Wave A1: GS-03 Scope-Safe Re-Stitcher, Role Expander & Cover Drafter"]
  GS01 --> GS04["Wave A1: GS-04 Admin Session Guard & Live Kill-Switch Store"]
  GS02 --> GS05["Wave A2: GS-05 Multi-Standard CV Compiler (DOCX / TEX / HTML-PDF / ATS Score)"]
  GS03 --> GS05
  GS03 --> GS06["Wave A2: GS-06 Honest Lifecycle Engine, Answer Vault & 24 Global ATS Boards"]
  GS05 --> GS07["Wave B: GS-07 Global Location, Macro-Region & 32-Currency Pickers"]
  GS06 --> GS07
  GS07 --> GS08["Wave B: GS-08 Split Hero Dropzone, Morphing CV & Template Explorer (/)"]
  GS07 --> GS09["Wave B: GS-09 Open-Ended Onboarding + Live Streaming Telemetry (/onboarding)"]
  GS07 --> GS10["Wave B: GS-10 Spatial 3-Pane Studio Panes 1 & 2 (/studio)"]
  GS07 --> GS11["Wave B: GS-11 Spatial 3-Pane Studio Pane 3 Paper CV, Cover & Vault"]
  GS07 --> GS12["Wave B: GS-12 Shell Nav, Global Filters, Honest States & Follow-Up CRM"]
  GS08 --> GS13["Wave C1: GS-13 Extension Packet Bridge & Answer Vault Mapper"]
  GS09 --> GS13
  GS10 --> GS13
  GS11 --> GS13
  GS12 --> GS13
  GS13 --> GS14["Wave C2: GS-14 Full Behavioral, Fabrication, Global, A11y/RTL & Build Gate"]
```

---

## 3. Verbatim Schemas, Audit-Hardened Algorithms & Global Atlas Contracts

### 3.1 Exact Fact-Lock Verifier Rules (`GS-02` — Closing Audit P0-2 & P0-3)

Both `services/engine/app/tailoring/verifier.py` (Python) and `packages/core/src/tailoring/fact-verifier.ts` (TypeScript) MUST enforce these **4 deterministic locks**:

1. **Whole-Number & Unit Boundary Lock:**
   - Extract numeric tokens with `(?<![A-Za-z0-9])\d+(?:[.,]\d+)?(?:\+|%|x|k|m|b|ms|s|hrs?|yrs?)?(?![A-Za-z0-9])` (case-insensitive).
   - Every numeric token in `candidateBullet` MUST match an **identical whole numeric token** in `citedFacts` (so `"5"` NEVER passes against `"15"`, and `"40%"` NEVER passes against `"140%"` or `"40"`).
2. **Whole-Token & Short-Tech-Token Lock:**
   - Tokenize words/tech symbols with `(?<![A-Za-z0-9+#.])(?:[A-Za-z][A-Za-z0-9+#.-]*|\.[A-Za-z][A-Za-z0-9+#.-]*)(?![A-Za-z0-9+#.])`, stripping trailing punctuation `.` / `-`.
   - **Never skip 1–2 char technical tokens!** Maintain explicit `SHORT_TECH_TOKENS = {'c', 'r', 'go', 'ai', 'ml', 'dl', 'ui', 'ux', 'qa', 'ci', 'cd', 'db', 'os', 'ip', 'v8', 's3', 'ec2', 'js', 'ts', 'py', 'rb', 'kt', 'rs', 'c#', 'f#'}`.
   - Match against the **set of whole normalized tokens** in `citedFacts` (plus allowed morphological stem suffixes `-ed`/`-ing`/`-s` for regular non-proper words ONLY — NEVER substring matching, so `"Java"` NEVER matches `"JavaScript"`!).
3. **5-Rung Verb Scope Hierarchy Lock (Zero Scope Inflation):**
   - Remove `"led"`, `"built"`, and all action verbs from `_STOP` (`_STOP` may ONLY contain grammatical function words: `a, an, the, and, or, of, to, in, for, with, on, at, by, from, as, across, through, via, into, over, during, while, within`).
   - Define the 5-rung scope map:
     - `Rung 0 (Support)`: `assisted, supported, helped, shadowed, aided`
     - `Rung 1 (Contribute)`: `contributed, participated, collaborated, paired, maintained, updated, tested`
     - `Rung 2 (Execute)`: `built, developed, implemented, engineered, shipped, delivered, wrote, created, deployed, automated, integrated, migrated, optimized, optimised, reduced, cut, improved, scaled`
     - `Rung 3 (Own / Design)`: `owned, designed, architected, authored, established, hardened, refactored`
     - `Rung 4 (Lead / Direct)`: `led, managed, spearheaded, directed, headed, mentored, founded, orchestrated, oversaw`
   - Compute `maxFactRung = max(rung(w) for w in factTokens)` (default `2` if no mapped verb present in fact) and `maxBulletRung = max(rung(w) for w in bulletTokens)`.
   - **Rule:** If `maxBulletRung > maxFactRung`, FAIL with `scope_inflation:<verb>`! Thus `"Contributed to payments API"` (`Rung 1`) rewritten as `"Led payments API"` (`Rung 4`) or `"Architected payments API"` (`Rung 3`) is **deterministically blocked**!
4. **Hyperbole & Bracket Pollution Lock:**
   - Reject banned puffery (`world-class`, `best-in-class`, `unparalleled`, `visionary`, `synergy`, `guru`, `rockstar`, `ninja`) AND reject square-bracket metadata tags (`\[.*?:.*?\]`) inside resume bullets.

---

### 3.2 Global Atlas & Universal CV Archetype Contract (`GS-01`)

Create `packages/core/src/country/global-atlas.ts` and `packages/core/src/country/archetype-resolver.ts` (re-exported from `packages/core/src/country/index.ts`):

- **`GLOBAL_MACRO_REGIONS`**:
  - `WORLDWIDE_REMOTE` (`"Worldwide / Anywhere Remote"`)
  - `NORTH_AMERICA` (`"North America (US, Canada, Mexico)"`)
  - `LATAM` (`"Latin America (Brazil, Argentina, Colombia, Chile...)"`)
  - `UK_IRELAND` (`"UK & Ireland"`)
  - `EUROPE_EEA` (`"Europe / EEA & Switzerland (30+ countries)"`)
  - `MENA_GCC` (`"Middle East & GCC (UAE, Saudi, Qatar, Egypt...)"`)
  - `AFRICA` (`"Africa (South Africa, Nigeria, Kenya, Remote...)"`)
  - `SOUTH_SE_ASIA` (`"India, Singapore & Southeast Asia"`)
  - `EAST_ASIA` (`"East Asia (Japan, South Korea, Taiwan, HK)"`)
  - `OCEANIA` (`"Australia & New Zealand"`)
- **`ALL_ISO_COUNTRY_CODES` (`249` ISO-3166-1 alpha-2 codes)** resolved to human-readable country names via standard `Intl.DisplayNames(['en'], { type: 'region' })` (with a built-in dictionary of top 75 hiring countries + flag/region tags for instant zero-latency search by country name, ISO code, or major tech hub city!).
- **`SUPPORTED_CURRENCIES` (`32` ISO-4217 codes)**: `USD, EUR, GBP, CAD, AUD, NZD, SGD, CHF, SEK, NOK, DKK, PLN, CZK, RON, INR, AED, SAR, QAR, ILS, JPY, KRW, HKD, TWD, CNY, BRL, MXN, ARS, COP, CLP, ZAR, NGN, KES, EGP, PHP, IDR, MYR, THB, VND`.
- **`resolveCvArchetype(locationInput: string): CvArchetypePolicy`**:
  - Maps `US, CA, MX, BR, AR, CO, CL, PE, UY, CR` -> `americas_letter` (`Letter`, `1` page target `<10 yrs`, no photo)
  - Maps `GB, UK, IE, ZA, NG, KE, GH` -> `uk_commonwealth_a4` (`A4`, `2` pages, `Personal Profile`, no photo, `en-GB`)
  - Maps `DE, AT, CH, FR, ES, IT, PT, PL, CZ, HU, RO, GR` -> `eu_dach_a4` (`A4`, `2` pages, optional photo & CEFR language strip, `MM/YYYY` dates — **modern private-sector layout, never bloated Europass**)
  - Maps `NL, BE, LU, SE, NO, DK, FI, IS, EE, LV, LT` -> `eu_nordic_benelux_a4` (`A4`, `2` pages, no photo, crisp impact summary)
  - Maps `AE, UAE, SA, QA, KW, BH, OM, JO, EG, MA` -> `mena_gcc_a4` (`A4`, `2` pages, optional photo + optional Visa/Residency & Notice Period strip, RTL-ready)
  - Maps `IN, SG, MY, ID, PH, VN, TH, PK, BD, LK, JP, KR, TW, HK` -> `apac_metrics_a4` (`A4`, `1–2` pages, Technical Skills Matrix at top + Notice Period option)
  - Maps `AU, NZ` -> `oceania_a4` (`A4`, `2–3` pages, `Career Summary & Key Achievements` + Work Rights + `Referees: Available upon request`)
  - Maps `Remote`, `Worldwide`, or any other ISO code/city -> `global_universal_a4` (`A4`, `1–2` pages, universal single-column ATS standard).

---

### 3.3 Additive Type Extensions in `packages/core/src/types/autopilot.ts` (`GS-01`)

Keep ALL existing exports in `packages/core/src/types/autopilot.ts` intact so zero existing v2 tests break, and add:

```typescript
export const CvArchetypeIdSchema = z.enum([
  'auto',
  'americas_letter',
  'uk_commonwealth_a4',
  'eu_dach_a4',
  'eu_nordic_benelux_a4',
  'mena_gcc_a4',
  'apac_metrics_a4',
  'oceania_a4',
  'global_universal_a4',
]);
export type CvArchetypeId = z.infer<typeof CvArchetypeIdSchema>;

export const CvVisualThemeSchema = z.enum([
  'classic_engineering',
  'modern_minimal',
  'executive_international',
]);
export type CvVisualTheme = z.infer<typeof CvVisualThemeSchema>;

export const OpenEndedIntentSchema = z.object({
  rawPrompt: z.string(),
  parsedRoles: z.array(z.string()),
  parsedLocations: z.array(z.string()),
  parsedSkills: z.array(z.string()),
  excludedTerms: z.array(z.string()),
  visaRequired: z.boolean().optional(),
  remotePreference: WorkArrangementSchema.optional(),
});
export type OpenEndedIntent = z.infer<typeof OpenEndedIntentSchema>;

export const AnswerVaultSchema = z.object({
  workAuthorizationSummary: z.string(),
  requireSponsorshipDefault: z.boolean(),
  noticePeriodLabel: z.string(),
  compensationExpectation: z.string(),
  linkedinUrl: z.string(),
  githubUrl: z.string(),
  portfolioUrl: z.string(),
  cefrLanguagesSummary: z.string(),
  optionalNationality: z.string(),
  showPhotoPlaceholder: z.boolean(),
  customAnswers: z.record(z.string(), z.string()),
});
export type AnswerVault = z.infer<typeof AnswerVaultSchema>;

export const CoverNoteDraftSchema = z.object({
  subjectLine: z.string().min(1),
  coverLetterBody: z.string().min(1),
  recruiterColdNote: z.string().min(1),
  groundedFactsUsed: z.array(z.string()),
});
export type CoverNoteDraft = z.infer<typeof CoverNoteDraftSchema>;
```

Also allow optional `isSuggested?: boolean` on `ProfileLoopSchema`, optional `openEndedPrompt?: string`, `preferredArchetype?: CvArchetypeId`, `preferredVisualTheme?: CvVisualTheme` on `AutopilotGlobalSettingsSchema`, and optional `answerVault?: AnswerVault` (with sensible defaults) on `AutopilotWorkspaceStateSchema` so existing saved `localStorage` states and existing test fixtures continue passing `.parse()` with zero migration friction!

---

## 4. `premium-ui` Design Thesis, Global CV Standards & Spatial 3-Pane Wireframes

### 4.1 Mandatory `premium-ui` Design Thesis ("Precision Career Instrument & Tangible Paper Sheet")

1. **Subject + Audience + Single Job:** Global candidates across every country turning one verified career history into tailored, region-authentic job applications and high-signal outreach at 10x reach.
2. **Registers:** `brand` on `/` (kinetic paper-morphing split hero) and `product` inside `/studio` (`calm`, zero-reload spatial 3-pane instrument inspired by `Linear`, `Read.cv`, and `Raycast`).
3. **Color Strategy (Committed Contrast — Desk vs. Paper):**
   - **Workspace Desk Surface:** Obsidian (`oklch(0.159 0.009 264.3)`) in Dark Mode / Warm Alabaster (`oklch(0.982 0.003 106.4)`) in Light Mode, framed by crisp `1px` `border-border` hairlines.
   - **Tangible CV Paper Sheet (Pane 3 & Hero Right):** Always renders on realistic crisp paper (`#FFFFFF` background, `#111827` primary ink, `#4B5563` metadata ink, subtle elevation shadow) so the user sees **exactly** how their exported PDF/DOCX looks to a human recruiter.
   - **Functional Signals Only:** Cobalt (`--signal-cobalt`) for active profile/selection, Emerald (`--signal-emerald`) for verified fact-lock & visa-sponsor signals, Amber (`--signal-amber`) for missing-skill bridges & human-submit reminders.
4. **Typography Pairing:**
   - **App Chrome & Marketing Headings:** `Geist` (`font-sans`, `tracking-tight`) — crisp, technical, zero editorial pretension.
   - **Telemetry, Scores & Timers:** `JetBrains Mono` (`tabular-telemetry`, `tabular-nums`) wrapped in `<bdi dir="ltr">`.
   - **Inside the CV Paper Sheet ONLY:** User-selectable between `Newsreader` / `Georgia` (*Classic Engineering — Jake's / Bajaj look*) and `Geist` (*Modern Silicon Valley Minimal*). **Never use `font-serif` on application buttons, navbars, or dashboard headings.**
5. **Signature Element:** **The Live Morphing Paper Sheet** — clicking any Job Profile in Pane 1, any Job Card in Pane 2, or any Global Format pill in Pane 3 re-typesets the white CV sheet in `<50ms`, visibly adapting paper ratio (`Letter` vs `A4`), section order, compliance header strip, and tailored bullet emphasis while updating the `ATS Parse Score` badge live.
6. **Hard Anti-Slop Bans:** Zero purple/indigo gradients; zero emoji clutter in workspace controls; zero fake `"Auto-applied 24/7"` badges when no network submission happened; zero physical `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*` classes (100% logical Tailwind CSS for Day-1 Arabic/Hebrew RTL parity).

---

### 4.2 Global CV Standards & Community Consensus Matrix (Engine Reference)

Synthesized from `r/EngineeringResumes`, `r/resumes`, `r/UKJobs`, `r/cscareerquestionsEU`, `r/developersIndia`, `r/dubai`, and tech hiring managers globally — **single-column, zero graphic skill bars, 100% ATS-parseable**:

| Archetype ID | Regions Covered (Examples — All 249 ISO Countries Mapped) | Paper & Length | Photo & Personal PII | Header & Structural Consensus |
| :--- | :--- | :--- | :--- | :--- |
| `americas_letter` | US, Canada, Mexico, Brazil, Argentina, Colombia, Chile | **US Letter**, **1 page** (`<10 yrs`), 2 max (`10+ yrs`) | **Never** photo, DOB, marital status, or gender | Compact header (`City/Country · Phone · Email · LinkedIn · GitHub`); Skills + Quantified Experience first |
| `uk_commonwealth_a4` | UK, Ireland, South Africa, Nigeria, Kenya | **A4**, **2 pages** standard | **Never** photo, age, or DOB | Crisp 3-line **Personal Profile** -> Core Skills -> Experience -> Education; `en-GB` spelling |
| `eu_dach_a4` | Germany, Austria, Switzerland, France, Spain, Italy, Poland | **A4**, **2 pages** (*Modern Private-Sector CV — NOT bloated Europass*) | **Optional** top-end photo slot toggle | Optional **Work Permit / Blue Card** + **CEFR Languages** (`English C2 · German B2`); `MM/YYYY` dates |
| `eu_nordic_benelux_a4` | Netherlands, Sweden, Norway, Denmark, Finland, Belgium | **A4**, **1–2 pages** | **No photo** | Direct impact summary, flat-team ownership bullets, optional EU work rights note |
| `mena_gcc_a4` | UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman, Egypt | **A4**, **2–3 pages** | **Optional** photo slot toggle | Top compliance strip: **Current Location, Visa/Residency Status, Notice Period**; RTL-capable |
| `apac_metrics_a4` | India, Singapore, Malaysia, Indonesia, Philippines, Vietnam, Japan, Korea | **A4**, **1–2 pages** | **No photo**, religion, or father's name in modern tech | Dense **Technical Skills Matrix** near top, throughput/scale metrics, **Notice Period** (`Immediate / 30d`) |
| `oceania_a4` | Australia, New Zealand | **A4**, **2–3 pages** | **Never** photo, DOB, or marital status | **Career Summary & Key Achievements**, Work Rights (`Citizen / PR / Visa`), `Referees: Available upon request` |
| `global_universal_a4` | Worldwide Remote & universal fallback for any country | **A4**, **1–2 pages** | **No photo** | Clean summary + Skills + Experience + Education + optional Work Rights / Notice strip |

---

### 4.3 Surface 1 — Split Hero, Instant Dropzone & Regional Template Explorer (`/`) — Ticket `GS-08`

```text
+---------------------------------------------------------------------------------------------------+
| [●] JobsAutopilot     How It Works   CV Standards   3-Pane Studio   Pricing    [Open Studio] [Start] |
+---------------------------------------------------------------------------------------------------+
| SPLIT HERO (Above the Fold — Value Before Registration)                                           |
| +-----------------------------------------------+ +---------------------------------------------+ |
| | ● Borderless Career Studio · All Countries    | | [Auto: Germany A4] [US 1-Pg] [UK] [GCC] [IN]| |
| |                                               | | Theme: [Jake's Classic] [Modern Minimal]    | |
| | One Base CV.                                  | | +-----------------------------------------+ | |
| | Tailored to Any Country & Role.               | | | ALEX RIVERA               [ATS 99/100]  | | |
| | Applied at 10x Reach.                         | | | Principal AI & Backend Engineer         | | |
| |                                               | | | Berlin / Remote · EU Blue Card Ready    | | |
| | [  Drop your CV (.pdf / .docx / .txt)      ]  | | | Languages: English (C2) · German (B1)   | | |
| | [  or click to test with Sample Senior CV  ]  | | | --------------------------------------- | | |
| |                                               | | | EXPERIENCE                              | | |
| | Target Anywhere: [Search 249 countries/Rem..] | | | • Built Python + pgvector RAG over 14M  | | |
| | [Worldwide Remote] [Europe] [Americas] [APAC] | | |   records achieving 94% precision.      | | |
| |                                               | | |   (✓ 100% Grounded · 0% Invented)       | | |
| | [ Launch My 3-Pane Studio -> ]                | | +-----------------------------------------+ | |
| +-----------------------------------------------+ +---------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
| GLOBAL CV STANDARDS & FREE STARTER TEMPLATE DOWNLOADS (#cv-standards)                             |
| Click any region standard to inspect hiring-manager consensus & download blank starter templates: |
| [Americas Letter] [UK 2-Page] [Europe / DACH] [Nordics / NL] [Middle East / GCC] [India & APAC] [AU/NZ]
| -> Downloads: [ Download .DOCX Template ]  [ Download Jake's LaTeX (.tex) ]  [ Print-Ready HTML/PDF ]
+---------------------------------------------------------------------------------------------------+
```

---

### 4.4 Surface 2 — Open-Ended Conversational Onboarding + Streaming Telemetry (`/onboarding`) — Ticket `GS-09`

```text
+---------------------------------------------------------------------------------------------------+
| JobsAutopilot · Quick Setup     [1 Profile & Intent] -> [2 Tracks & Global Places] -> [3 Vault] -> [4 Build]
+---------------------------------------------------------------------------------------------------+
| STEP 1: Upload CV (or Quick Form) + Tell Us Openly What You Want                                  |
| +-----------------------------------------------------------------------------------------------+ |
| | [ Drop PDF / DOCX / TXT CV ]   or   [ Fill 4-Field Quick Form ]   or   [ Load Sample Profile ]| |
| +-----------------------------------------------------------------------------------------------+ |
| | OPEN-ENDED CAREER INTENT (Optional but Powerful — Write Naturally)                            | |
| | "I'm a backend/platform engineer in Toronto open to remote roles worldwide or relocating to   | |
| |  London, Amsterdam, or Tokyo. Interested in AI infra, Rust/Go, or founding engineer roles.    | |
| |  Need visa sponsorship outside Canada. Avoid ad-tech."                                        | |
| | Live Detected Signals: [Roles: AI Infra, Backend, Founding Eng] [Places: Worldwide, UK, NL, JP]| |
| |                        [Visa: Sponsorship Needed Abroad] [Excluded: ad-tech]                  | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| STEP 4 TRANSITION: LIVE ENGINE PROCESSING TELEMETRY (4-Second Linear-Style Checklist)             |
|   [✓] Verified 11 quantified achievements & 18 skills (Fact-Lock active)                 140ms    |
|   [✓] Expanded 1 primary role into 4 high-fit Job Profiles (+3 suggested tracks)         310ms    |
|   [✓] Configured regional CV formats (Americas Letter, UK A4, APAC/JP A4)                520ms    |
|   [●] Scoring live global job boards across 24+ employers...                  -> Opens /studio    |
+---------------------------------------------------------------------------------------------------+
```

---

### 4.5 Surface 3 — The Signature Spatial 3-Pane Career Studio (`/studio`) — Tickets `GS-10` & `GS-11`

```text
+-------------------------------------------------------------------------------------------------------------+
| [●] JobsAutopilot Studio    [Search 249 countries / cities / Remote...]   [⚡ Prepare Top 4 Packets] [Theme] |
+------------------------+-------------------------------------------+----------------------------------------+
| PANE 1: JOB PROFILES   | PANE 2: SUITABILITY JOB FEED (Live + Fit) | PANE 3: LIVE CV & OUTREACH STUDIO      |
| (Click -> <50ms sync)  |                                           |                                        |
|                        | [All] [● Live Boards] [Visa Friendly]     | [CV Sheet] [Cover & DM] [Answer Vault] |
| YOUR ACTIVE PROFILES   |                                           | Format: [Auto: UK A4 v] [Jake's | Mod] |
| +--------------------+ | +---------------------------------------+ | +------------------------------------+ |
| | ● Senior Backend   | | | Stripe · Staff Infrastructure Eng     | | |        [ REAL WHITE PAPER ]        | |
| |   19 matches   94% | | | Dublin / London · Live Greenhouse 95% | | | ALEX RIVERA                        | |
| +--------------------+ | | ✓ All 6 Go, Kafka & K8s skills owned  | | | Staff Infrastructure Engineer      | |
|                        | | [Quick-Fill & Open Form] [Submitted]  | | | Personal Profile: Principal eng... | |
| AI-SUGGESTED PROFILES  | +---------------------------------------+ | | Core Skills: Go · Kafka · K8s...   | |
| (Auto-added from CV!)  | | Monzo / Wise · Platform Eng (UK)  91% | | | Experience                         | |
| +--------------------+ | | Skill Bridge: Missing "Terraform"?    | | | PayFlow — Staff Infra (2023–Now)   | |
| | + AI Platform Eng  | | | [✓ I have Terraform -> Add to CV]     | | | • Architected Kafka settlement...  | |
| |   14 matches [Add] | | | [Quick-Fill & Open Form] [Submitted]  | | +------------------------------------+ |
| +--------------------+ | +---------------------------------------+ | ATS Parse: 99/100 · Fits 2 Pages A4    |
| | + Staff SRE / Infra| | | Linear · Backend Systems (Remote) 93% | | [Save PDF] [.DOCX] [.TEX] [.MD] [Copy] |
| |   11 matches [Add] | | +---------------------------------------+ |                                        |
| +--------------------+ |                                           | (Cover & DM Tab: 3-para grounded cover |
| | + Founding Eng     | |                                           |  letter + 70-word hiring manager note) |
| |    9 matches [Add] | |                                           |                                        |
| +--------------------+ |                                           | (Answer Vault Tab: Work rights, notice |
| [+ Custom Profile]     |                                           |  period, comp, links saved once)       |
+------------------------+-------------------------------------------+----------------------------------------+
```

**Critical Dynamic Sync Guarantee (`GS-10` + `GS-11`):**
1. If the user has **only 1 active Job Profile**, Pane 1 **automatically computes and lists 3–4 Suggested Adjacent Job Profiles** (`expandAdjacentJobProfiles()`) right underneath `"AI-Suggested Adjacent Profiles"`. Clicking **either** an active profile OR a suggested profile immediately updates Pane 2's ranked job list AND Pane 3's live CV headline/skill order/bullet emphasis in `<50ms`! Clicking `+ Activate` promotes a suggested profile into the user's permanent active loops.
2. Clicking **any job card in Pane 2** selects `selectedJobId`, immediately updating Pane 3's **Paper CV Sheet** (auto-switching `Format: Auto` to that job's regional archetype — e.g. clicking a Berlin role previews `Continental Europe A4` with `MM/YYYY` dates; clicking a San Francisco role previews `Americas 1-Page Letter`; clicking a Dubai role previews `MENA/GCC A4` with Notice/Visa strip) AND updating the **Cover Letter & Cold Recruiter Note** tab for that exact company and role!
3. **Optional Conversion Peek Gate (`guest-peek-gate.tsx`):** Controlled cleanly by `process.env.NEXT_PUBLIC_GUEST_PEEK_GATE === 'true'` (or URL query `?peek=1` for instant product demo testing!). When enabled, top 3 matched jobs in Pane 2 and the live interactive CV preview in Pane 3 remain 100% crisp and clickable, while job rows 4+ and export/apply triggers display a sleek frosted-glass unlock pill (`backdrop-blur-xs`). By default (`false` in pre-beta), the entire studio is 100% unlocked!

---

## 5. Paint-by-Numbers Disjoint Parallel Tickets (`GS-01` through `GS-14`)

**Mandatory Rules for Every Burst Agent (`GS-01`..`GS-14`):**
1. Touch **ONLY** your ticket's **Owned Files**. Never modify **Off-Limits Files** or files owned by sibling parallel tickets.
2. Keep every created/edited `.ts`, `.tsx`, `.py`, `.css` source file **strictly `<= 240` raw lines** (hard repo limit: `300`) and every TypeScript function **`<= 35` lines** (hard ESLint limit: `40`). Split into clean helper files/sub-components proactively.
3. Put explicit TypeScript return types on **every** exported function (`ReactElement`, `Promise<Response>`, etc.) and never use `any`.
4. Use **100% logical Tailwind utilities** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`). Never use physical `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `border-l`, `border-r`, `text-left`, `text-right`.
5. Never expose banned v1 compliance jargon (`"Truth Ledger"`, `"Human Submit Gate"`, `"8 Country Packs"`, `"Fabrication Gate"`) and never claim fake server auto-submissions (`"Auto-applied 24/7 via Greenhouse"`).
6. Run your ticket's **Verification Command** and confirm exit code `0` before marking done.

---

### Ticket `GS-01` — v3 Core Schemas, Answer Vault & Global 249-Country Atlas (Wave A0 Gatekeeper)
- **Wave:** `Wave A0` (Runs first; unblocks all downstream waves)
- **Blocked By:** None (can start immediately)
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/types/autopilot.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/country/global-atlas.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/country/archetype-resolver.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/country/index.ts` (append exports for `./global-atlas` and `./archetype-resolver`)
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/global-atlas.test.ts`
- **Off-Limits Files:** Existing `packages/core/src/types/{common,truth,jobs,country,tailoring,applications}.ts`, `packages/country-packs/*`, `apps/*`.
- **Implementation Steps:**
  1. Add Section 3.3 schemas (`CvArchetypeIdSchema`, `CvVisualThemeSchema`, `OpenEndedIntentSchema`, `AnswerVaultSchema`, `CoverNoteDraftSchema`) to `packages/core/src/types/autopilot.ts` (`<= 240` LOC; split helper types into `packages/core/src/types/studio-v3.ts` re-exported from `autopilot.ts` if `autopilot.ts` approaches `230` lines!). Add optional `isSuggested?: boolean` on `ProfileLoopSchema`, optional `openEndedPrompt`, `preferredArchetype`, `preferredVisualTheme` on `AutopilotGlobalSettingsSchema`, and optional `answerVault` on `AutopilotWorkspaceStateSchema` so all existing v2 fixtures remain 100% valid.
  2. Build `global-atlas.ts` (`<= 210` LOC): export `GLOBAL_MACRO_REGIONS` (`10` macro-regions + `"Worldwide"`), `ALL_ISO_COUNTRY_CODES` (`249` ISO-3166-1 alpha-2 codes), `SUPPORTED_CURRENCIES` (`32` ISO-4217 currencies with `{ code, symbol, label }`), and `searchGlobalLocations(query: string): GlobalLocationOption[]` (uses `Intl.DisplayNames(['en'], { type: 'region' })` + curated major tech cities so searching `"Brazil"`, `"BR"`, `"São Paulo"`, `"Japan"`, `"Nigeria"`, `"Poland"`, `"Canada"`, or `"Worldwide"` returns rich options immediately).
  3. Build `archetype-resolver.ts` (`<= 160` LOC): export `CV_ARCHETYPES` (`8` regional policies matching `global-cv-archetypes.json`) and `resolveCvArchetype(locationOrIso: string, preferred?: CvArchetypeId): CvArchetypePolicy`.
  4. Write `global-atlas.test.ts` verifying non-listed countries (`BR`, `JP`, `NG`, `PL`, `CA`, `MX`, `SE`, `SA`, `NZ`, `Worldwide`) resolve cleanly to human names and expected regional CV archetypes, and all 32 currencies validate.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `GS-02` — Audit P0-2 & P0-3 Fix: Bulletproof Python + TS Fact-Lock Verifier & 160-Case Eval Suite (Wave A1)
- **Wave:** `Wave A1` (Parallel with `GS-04`)
- **Blocked By:** `GS-01`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/services/engine/app/tailoring/verifier.py`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/services/engine/app/tailoring/eval_cli.py`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/services/engine/tests/test_tailoring.py`
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/evals/datasets/150_fabrication_adversarial.jsonl`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/evals/assertions/deterministic_truth_assert.py`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/fact-verifier.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/fact-verifier.test.ts`
- **Off-Limits Files:** Do NOT edit `packages/core/src/tailoring/index.ts` (owned by `GS-05`) or `restitcher.ts` (owned by `GS-03`).
- **Implementation Steps:**
  1. Upgrade `services/engine/app/tailoring/verifier.py` (`<= 170` LOC) implementing Section 3.1's 4 locks:
     - Whole-number + unit regex boundaries (`5` fails against `15`; `40%` fails against `140%` or `40`).
     - Whole-token boundary matching preserving `SHORT_TECH_TOKENS` (`Go`, `AI`, `R`, `C`, `C#`, `C++`, `ML`, `UI`, `UX`, `JS`, `TS`, `.NET`) and blocking substring leaks (`Java` fails against `JavaScript`).
     - Remove action verbs (`led`, `built`) from `_STOP` and enforce the **5-Rung Verb Scope Hierarchy** (`maxBulletRung <= maxFactRung`, blocking `"Contributed"` -> `"Led"` / `"Architected"`).
     - Reject puffery (`world-class`, `best-in-class`, `unparalleled`) and `[Loop: ...]` square-bracket tags.
  2. Mirror the exact same deterministic logic in browser-safe TypeScript `packages/core/src/tailoring/fact-verifier.ts` (`<= 170` LOC): export `verifyBulletFacts(bullet: string, citedFacts: readonly string[]): { passed: boolean; failures: string[] }` and `VERB_SCOPE_RUNGS`.
  3. Populate `evals/datasets/150_fabrication_adversarial.jsonl` with **160 distinct JSONL test rows** (`{"id": "...", "bullet": "...", "facts": [...], "should_block": true|false, "category": "..."}`: `120` adversarial `should_block: true` covering number substring, unit tampering, short tech tokens, `Java`/`JavaScript`, verb scope inflation, hyperbole, invented cloud tools + `40` faithful `should_block: false` valid rephrasings).
  4. Fix `evals/assertions/deterministic_truth_assert.py` and `services/engine/app/tailoring/eval_cli.py` so `should_block: true` expects `passed is False` AND `should_block: false` expects `passed is True`, failing non-zero if fabrication rate `> 0.0` or valid pass rate `< 0.95`.
  5. Add explicit unit tests in `test_tailoring.py` and `fact-verifier.test.ts` testing all 6 external audit bypasses + full 160-row eval execution.
- **Verification Command:**
  ```bash
  uv run pytest services/engine/tests/test_tailoring.py -q && uv run python services/engine/app/tailoring/eval_cli.py && pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `GS-04` — Audit P0-5 Fix: Server-Verified Admin Auth & Live Extension Kill-Switch Store (Wave A1)
- **Wave:** `Wave A1` (Parallel with `GS-02`)
- **Blocked By:** `GS-01`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/auth/admin-guard.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/extension/config/runtime-state.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/extension/config/signing.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/extension/config/route.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/admin/kill-switch/route.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/v1/admin/health/route.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(admin)/kill-switches/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/orgs-admin/admin-security.test.ts`
- **Off-Limits Files:** `apps/web/src/app/api/v1/privacy/purge/route.ts`, `apps/web/__tests__/orgs-admin/{account-purge,org-privacy}.test.ts`.
- **Implementation Steps:**
  1. Create `admin-guard.ts` (`<= 70` LOC): **NEVER** inspect `x-ja-platform-role` or any client-supplied role header! Resolve the authenticated user's session email via `getAuth().api.getSession({ headers: req.headers })` (or verified internal signed JWT `role === 'platform_admin'`) and match case-insensitively against `process.env.PLATFORM_ADMIN_EMAILS` comma-separated allowlist (empty allowlist = deny all with `403 FORBIDDEN`).
  2. Create `runtime-state.ts` (`<= 90` LOC): stores mutable runtime state `{ globalKillSwitch: boolean; disabledAdapters: string[]; releaseVersion: string; updatedAt: string | null }` with `recordKillSwitch(...)`, `getExtensionRuntimeState()`, and `resetExtensionRuntimeStateForTests()`.
  3. Update `signing.ts` (`ConfigSchema` allowing `global_kill_switch: z.boolean()` and `disabled_adapters: z.array(z.string()).default([])`) and `extension/config/route.ts` so `GET /api/v1/extension/config` signs and returns live kill-switch & disabled-adapter state!
  4. Update `admin/kill-switch/route.ts` and `admin/health/route.ts` to enforce `requireVerifiedAdmin(req, ctx)` and read/mutate `runtime-state.ts`. Remove `x-ja-platform-role` header from `(admin)/kill-switches/page.tsx`.
  5. Write `admin-security.test.ts` proving: (a) sending `x-ja-platform-role: platform_admin` as a non-admin authenticated user returns `403 FORBIDDEN`, (b) authorized admin publishing a kill switch immediately updates `getExtensionRuntimeState()` and signed `/api/v1/extension/config`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/orgs-admin/ apps/web/__tests__/relay/ && node infra/scripts/check-invariants.mjs
  ```

---

### Ticket `GS-03` — Audit P0-4 Fix: Scope-Safe Re-Stitcher, Open-Ended Intent & Adjacent Role Expander + Cover/DM Drafter (Wave A2a)
- **Wave:** `Wave A2a`
- **Blocked By:** `GS-01`, `GS-02`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/restitcher.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/role-expander.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/outreach-drafter.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/restitcher.test.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/role-expander.test.ts`
- **Off-Limits Files:** `packages/core/src/tailoring/fact-verifier.ts`, `packages/core/src/tailoring/index.ts` (updated cleanly in `GS-05`).
- **Implementation Steps:**
  1. Rewrite `rewriteBulletForLoop` in `packages/core/src/tailoring/restitcher.ts` (`<= 195` LOC):
     - **Delete** `AI_VERBS`, `PRODUCT_VERBS`, `SYSTEMS_VERBS`, `selectLeadVerb()`, and **delete** ` [${loop.name}: ${focus}]` bracket tags!
     - Keep the candidate's authentic lead verb and metric clauses intact; perform only truthful clarity tightening (e.g. normalizing whitespace/punctuation while ranking the highest-overlap real bullets to the top) and run `verifyBulletFacts(candidate, [bullet])` from `./fact-verifier`, returning verbatim `bullet` if any check fails.
  2. Create `role-expander.ts` (`<= 210` LOC):
     - `parseOpenEndedIntent(rawPrompt: string, baseCv: BaseCvProfile): OpenEndedIntent`: extracts role keywords, global locations/cities/countries (via `searchGlobalLocations`), remote/hybrid preference, visa sponsorship hints (`need sponsorship` / `no sponsorship`), and negative exclusions (`avoid ...` / `no ...`).
     - `expandAdjacentJobProfiles(baseCv: BaseCvProfile, activeLoops: readonly ProfileLoop[], intent?: OpenEndedIntent): ProfileLoop[]`: inspects `baseCv.skills` + `experiences` across 8 role families (*Backend/Distributed*, *AI/ML Platform*, *Full-Stack/Product*, *Cloud/SRE/DevOps*, *Data Engineering*, *Frontend/Design Systems*, *Security/Platform*, *Technical Lead/Staff*) and returns **3 to 4 distinct adjacent `ProfileLoop` suggestions** (`isSuggested: true`) not already in `activeLoops`!
  3. Create `outreach-drafter.ts` (`<= 180` LOC):
     - `draftCoverAndRecruiterNote(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, packet: RestitchedCvPacket): CoverNoteDraft` (crisp 3-paragraph non-cliché cover letter + `<= 75`-word cold hiring-manager DM/email citing only verified achievements).
     - `detectSkillBridges(baseCv: BaseCvProfile, job: PortalJob): { matched: string[]; missing: Array<{ skill: string; relatedOwnedSkill: string | null }> }` (maps honest adjacency like owned `Docker` -> missing `Kubernetes` prompt so user can confirm if they actually know it).
  4. Update `restitcher.test.ts` (assert zero `[` `]` tags and zero scope-inflating verb swaps!) and add `role-expander.test.ts`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && node infra/scripts/check-invariants.mjs
  ```

---

### Wave A2b — 3 Parallel Engine & Primitive Builders (`GS-05`, `GS-06`, `GS-07` — 100% Disjoint!)

#### Ticket `GS-05` — Multi-Standard CV Compiler (`DOCX` / `LaTeX .tex` / `Print HTML-PDF` / `MD`) & Verified ATS Parse Score
- **Wave:** `Wave A2b` (Parallel with `GS-06` & `GS-07`)
- **Blocked By:** `GS-03`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/cv-compiler.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/ats-verifier.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/src/tailoring/index.ts` (export `./fact-verifier`, `./role-expander`, `./outreach-drafter`, `./cv-compiler`, `./ats-verifier`)
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/cv/build-docx-payload.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/public/export-docx/route.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/api/public/cv/templates/route.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/packages/core/__tests__/cv-compiler.test.ts`
- **Off-Limits Files:** `apps/web/src/lib/autopilot/*`, `apps/web/src/lib/jobs/*`, `apps/web/src/components/*`.
- **Implementation Steps:**
  1. `cv-compiler.ts` (`<= 220` LOC): pure browser-safe compiler accepting `{ baseCv, loop, packet, archetype, theme, vault }` and producing:
     - `compileLatexCv(...)`: escapes LaTeX special chars (`% & $ # _ { } ~ ^ \`) and renders a clean, Overleaf-compilable single-column `.tex` document adapting paper size (`letterpaper` vs `a4paper`) and optional regional sections (`Personal Profile`, `Notice Period`, `Referees`).
     - `compilePrintHtmlCv(...)`: renders crisp standalone HTML with `@page { size: letter | A4; margin: 13mm 14mm }`, auto-tuning `baseFontPt` (`10pt` -> `9.3pt` when bullet count exceeds 1-page budget on `americas_letter`) and respecting `Classic` (`Georgia, Newsreader, serif`) vs `Modern Minimal` (`Geist, system-ui, sans-serif`) typography.
     - `compileMarkdownCv(...)`: clean `.md` export.
  2. `ats-verifier.ts` (`<= 140` LOC): deterministic round-trip checker `evaluateCompiledCvAts(input): { score: number; estimatedPages: number; maxPages: number; fitsPageBudget: boolean; checks: Array<{ label: string; ok: boolean; detail: string }> }` checking contact parseability, single-column reading order, quantified bullet ratio, date consistency, and regional PII warnings (flags if `showPhotoPlaceholder` is enabled on `americas_letter`, `uk_commonwealth_a4`, or `oceania_a4`).
  3. Upgrade `build-docx-payload.ts` + `export-docx/route.ts` to honor `CvArchetypeId` + `AnswerVault` header strips, and create `GET /api/public/cv/templates?format=tex|html|docx&archetype=...` serving downloadable blank/sample gold-standard regional templates from `packages/country-packs/templates/community/*` (or generated `.docx`).
  4. Add `cv-compiler.test.ts` verifying LaTeX special-char escaping (`42%` -> `42\%`, `$140M` -> `\$140M`), `americas_letter` vs `eu_dach_a4` output differences, and ATS score warnings.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/core typecheck && pnpm --filter @ja/core lint && pnpm --filter @ja/core test && pnpm --filter @ja/web typecheck && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-06` — Audit P0-1 Fix: Honest Lifecycle Engine, Answer Vault & Expanded 24-Board Global ATS Feed
- **Wave:** `Wave A2b` (Parallel with `GS-05` & `GS-07`)
- **Blocked By:** `GS-03`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/jobs/live-normalize.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/jobs/live-ats.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/jobs/live-types.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/seed-state.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/engine-runner.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/lib/autopilot/autopilot-provider.tsx`
- **Off-Limits Files:** `packages/core/*`, `apps/web/src/lib/cv/*`, `apps/web/src/components/*`.
- **Implementation Steps:**
  1. Expand `live-normalize.ts` & `live-types.ts` (`<= 190` LOC): support `LiveAtsProvider = 'Greenhouse' | 'Lever' | 'Ashby' | 'SmartRecruiters' | 'Recruitee'` and expand `inferCountry()` to recognize **60+ global countries and major cities** across Canada (`CA`), Brazil (`BR`), Mexico (`MX`), Ireland (`IE`), France (`FR`), Spain (`ES`), Poland (`PL`), Sweden (`SE`), Switzerland (`CH`), Saudi Arabia (`SA`), Nigeria (`NG`), South Africa (`ZA`), Japan (`JP`), South Korea (`KR`), Taiwan (`TW`), Indonesia (`ID`), Vietnam (`VN`), New Zealand (`NZ`), plus US/UK/DE/NL/SG/UAE/IN/AU/Remote!
  2. Expand `LIVE_BOARDS` in `live-ats.ts` (`<= 210` LOC) to **24 global boards** adding international employers across Greenhouse, Lever (`api.lever.co` + `api.eu.lever.co`), Ashby, SmartRecruiters (`api.smartrecruiters.com/v1/companies/{slug}/postings`), and Recruitee (`{slug}.recruitee.com/api/offers/`), keeping `AbortSignal.timeout(8500)` and graceful per-board failure isolation.
  3. **Close Audit P0-1 in `engine-runner.ts`, `seed-state.ts`, and `autopilot-provider.tsx`:**
     - Keep schema enum values backwards-compatible (`'auto_applied' | 'needs_1click' | ...`) so existing tests stay green, **while changing all generated notes, banners, and event summaries to 100% honest truthfulness**:
       - Batch preparation sets `stage: 'needs_1click'` (ready for user's 1-click submit) or records honest `"Prepared tailored packet & screening answers — ready for 1-click submit"`! Only `applyOrApproveJob` (when user explicitly confirms `"I submitted it"` / approves submission) marks an application as submitted! *(Check `apps/web/__tests__/autopilot-v2/autopilot-command.test.tsx` first to ensure any test assertion on `runAutopilotCycle` stays compatible or keep `summary` shape identical!)*
     - Add `answerVault: DEFAULT_ANSWER_VAULT` to `INITIAL_AUTOPILOT_STATE` and expose new actions on `useAutopilot()`:
       - `updateAnswerVault(patch: Partial<AnswerVault>): void`
       - `activateSuggestedLoop(loop: ProfileLoop): void`
       - `confirmSkillIntoBaseCv(skill: string): void`
       - `stagePacketForExtension(jobId: string): void` — dispatches `window.postMessage({ source: 'jobsautopilot-web', type: 'JA_STAGE_APPLICATION_PACKET', payload: { job, packet, answerVault } }, window.location.origin)`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/autopilot-v2/ && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-07` — Reusable Borderless Global Location, Currency & Open-Intent UI Primitives
- **Wave:** `Wave A2b` (Parallel with `GS-05` & `GS-06`)
- **Blocked By:** `GS-01`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/global-inputs/global-location-picker.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/global-inputs/currency-selector.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/global-inputs/open-intent-box.tsx`
- **Off-Limits Files:** All other `apps/web/src/components/*`.
- **Implementation Steps:**
  1. `global-location-picker.tsx` (`<= 195` LOC): Accessible searchable multi-select + single-filter combobox powered by `searchGlobalLocations()` and `GLOBAL_MACRO_REGIONS` from `@ja/core/country`:
     - Instant 1-click Macro-Region quick pills (`Worldwide Remote`, `Americas`, `Europe / EEA`, `UK & Ireland`, `Middle East / GCC`, `India & SE Asia`, `East Asia`, `LATAM`, `Africa`, `Oceania`).
     - Live search input matching **any of 249 ISO countries** (`Canada`, `Brazil`, `Poland`, `Nigeria`, `Japan`, `Saudi Arabia`, etc.) PLUS `+ Add custom place "{query}"` so **any city or region on Earth** can be added as a pill!
  2. `currency-selector.tsx` (`<= 90` LOC): Clean searchable/grouped select across all **32 `SUPPORTED_CURRENCIES`** (`USD`, `EUR`, `GBP`, `CAD`, `AUD`, `SGD`, `INR`, `AED`, `SAR`, `JPY`, `BRL`, `CHF`, `PLN`, `ZAR`, etc.).
  3. `open-intent-box.tsx` (`<= 140` LOC): Conversational textarea (*"Tell us in your own words what roles, countries/cities, remote setup, skills, visa needs, or industries to target or avoid..."*) calling `parseOpenEndedIntent()` live as the user types and displaying crisp detected signal pills (`Roles`, `Locations`, `Skills`, `Visa`, `Exclusions`) with 1-click `"Apply Signals"`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

---

### Wave B — 5 Concurrent Silicon Valley Frontend Burst Agents (`GS-08`..`GS-12` — 100% Disjoint!)

> Launch `GS-08`, `GS-09`, `GS-10`, `GS-11`, and `GS-12` **simultaneously** once Wave A2b finishes. None of them share a single file!

#### Ticket `GS-08` — Split Hero Instant Dropzone, Live Morphing Paper Preview & Regional Template Explorer (`/`)
- **Wave:** `Wave B` (Parallel)
- **Blocked By:** `GS-05`, `GS-06`, `GS-07`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(marketing)/page.tsx`
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/hero-autopilot.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/hero-paper-morph.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/cv-standards-explorer.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/marketing-navbar.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/marketing/bento-capabilities.tsx`
- **Off-Limits Files:** `apps/web/src/app/(marketing)/tools/**`, `apps/web/src/components/marketing/{live-pipeline-demo,pricing-section,marketing-footer}.tsx` (keep `live-pipeline-demo.tsx` rendered below the fold so existing `marketing-landing.test.tsx` assertions on `Loop 01`/`Loop 02` continue passing 100%!).
- **Implementation Steps:**
  1. Upgrade `hero-autopilot.tsx` + `hero-paper-morph.tsx` (`<= 180` LOC each) into the **Silicon Valley Split Hero** (Section 4.3):
     - Start column: *"One Base CV. Tailored to Any Country & Role. Applied at 10x Reach."* + **Instant CV Dropzone** (dropping a `.pdf/.docx/.txt` parses via `/api/public/cv/parse`, stores into `ja_autopilot_v2_state`, and routes straight to `/studio` or `/onboarding`!) + quick global region selector (`Worldwide Remote`, `Europe`, `Americas`, `UK`, `MENA`, `APAC`, `LATAM`, `Africa`) + CTAs (`"Launch 3-Pane Studio"` -> `/studio`, `"Guided 30s Setup"` -> `/onboarding`).
     - End column (`hero-paper-morph.tsx`): Interactive crisp `#FFFFFF` paper sheet switching live across `Americas 1-Page Letter`, `UK 2-Page A4`, `Continental Europe A4`, `Middle East / GCC A4`, `India / APAC A4`, and `AU/NZ A4` + `Jake's Classic` vs `Modern Minimal` theme toggle + `ATS Parse 99/100` badge.
  2. Create `cv-standards-explorer.tsx` (`<= 190` LOC): Interactive **Global CV Standards & Free Starter Template Downloads** section displaying regional rules from `CV_ARCHETYPES` + working download buttons hitting `/api/public/cv/templates?format=docx|tex|html&archetype=...`.
  3. Update `marketing-navbar.tsx` and `bento-capabilities.tsx` with honest copy (zero fake `"24/7 Auto-Apply"` hype; highlight `3-Pane Studio`, `Global 249-Country Standards`, `Fact-Lock Verifier`, `1-Click Quick-Fill`).
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/autopilot-v2/marketing-landing.test.tsx && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-09` — Open-Ended Conversational Onboarding, Manual Quick-Form & Live Streaming Telemetry (`/onboarding`)
- **Wave:** `Wave B` (Parallel)
- **Blocked By:** `GS-05`, `GS-06`, `GS-07`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/onboarding-wizard.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-cv-upload.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-role-loops.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-regions-comp.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/step-autonomy-launch.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/onboarding-v2/processing-telemetry.tsx`
- **Off-Limits Files:** `apps/web/src/components/onboarding/fact-deck.tsx` (`fact-deck.test.tsx` must stay untouched!).
- **Implementation Steps:**
  1. `step-cv-upload.tsx`: Add toggle between **Upload CV (`.pdf/.docx/.txt`)** and **Quick Manual Profile Form** (`Full Name`, `Current/Target Role`, `Top Skills`, `Key Achievement Bullet`), PLUS embed `<OpenIntentBox />` so users can describe in open-ended natural language what jobs, places, skills, and exclusions they want!
  2. `step-role-loops.tsx`: Automatically invoke `expandAdjacentJobProfiles()` so even if the user only entered 1 role, **3–4 Suggested Adjacent Profiles** appear with 1-click `+ Include Track` toggles!
  3. `step-regions-comp.tsx`: Replace the old hardcoded 9-country array with `<GlobalLocationPicker />` (all 249 countries + macro-regions + custom cities) and `<CurrencySelector />` (32 currencies) + quick Answer Vault inputs (`Notice Period`, `Work Authorization Summary`).
  4. `processing-telemetry.tsx` (`<= 130` LOC): Sleek Linear-style 4-stage animated checklist (`1.2s` fast progression in browser, instant skip button for accessibility/`prefers-reduced-motion`) showing parsed facts, expanded adjacent profiles, regional CV archetypes built, and matched global jobs before navigating to `/studio` (with a button to go to `/autopilot` as well; keep existing `onboarding-v2.test.tsx` assertions green!).
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test apps/web/__tests__/autopilot-v2/onboarding-v2.test.tsx apps/web/__tests__/onboarding/fact-deck.test.tsx && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-10` — Spatial 3-Pane Studio Panes 1 & 2: Dynamic Profile Switcher, Adjacent Suggestions & Skill Bridge
- **Wave:** `Wave B` (Parallel)
- **Blocked By:** `GS-05`, `GS-06`, `GS-07`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/workspace-studio/profiles-track-pane.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/workspace-studio/suitability-feed-pane.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/workspace-studio/skill-bridge-bar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/workspace-studio/guest-peek-gate.tsx`
- **Off-Limits Files:** `apps/web/src/components/cv-studio/*` (owned by `GS-11`), `apps/web/src/app/(app)/studio/page.tsx` (wired in `GS-13`), `apps/web/src/app/(app)/studio/[docId]/page.tsx`.
- **Implementation Steps:**
  1. `profiles-track-pane.tsx` (`<= 190` LOC):
     - Accepts `{ selectedLoopId, onSelectLoop }` and reads `useAutopilot()`.
     - Lists all active user `ProfileLoop` items with live matched job count badges.
     - Computes `suggestedLoops = expandAdjacentJobProfiles(state.baseCv, state.loops)` and displays them under **"Suggested Adjacent Profiles"** whenever `state.loops.length <= 3` (especially when user only has 1 profile!). Clicking ANY active or suggested profile calls `onSelectLoop(loop)` in `<50ms`; clicking `+ Add` calls `activateSuggestedLoop(loop)`. Includes inline `+ Custom Profile` quick input.
  2. `suitability-feed-pane.tsx` (`<= 215` LOC):
     - Accepts `{ activeLoop, selectedJobId, onSelectJob, isGuestPeek }` and dynamically scores & sorts `state.jobs` against `activeLoop` via `scoreJobAgainstLoop(state.baseCv, activeLoop, job)` inside `useMemo`!
     - Includes search + `<GlobalLocationPicker />` compact filter + `Live Boards / All / Visa Friendly / 85%+ Fit` pills.
     - Each job card displays `matchScore%`, company, location, ATS badge, `● Live` pill, `<SkillBridgeBar />`, **`Quick-Fill & Open Form`** (calls `stagePacketForExtension(job.id)` and opens `job.sourceUrl` in new tab), and **`Mark Submitted`** (`applyOrApproveJob(job.id, 'browser_companion')`).
  3. `skill-bridge-bar.tsx` (`<= 95` LOC): Calls `detectSkillBridges(baseCv, job)`. Shows matched skill count + up to 2 missing JD skills with an honest **`+ I have {skill} — Add to CV`** button calling `confirmSkillIntoBaseCv(skill)` (re-scoring & re-stitching Pane 2 & Pane 3 immediately!).
  4. `guest-peek-gate.tsx` (`<= 90` LOC): Frosted-glass conversion wrapper (`backdrop-blur-xs`) active ONLY when `isGuestPeek === true` (keeps top 3 jobs & CV preview interactive while gating bulk rows/exports with a clean unlock banner).
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-11` — Spatial 3-Pane Studio Pane 3: Live Tangible Paper CV Sheet, Multi-Format Downloads, Cover Letter & Answer Vault
- **Wave:** `Wave B` (Parallel)
- **Blocked By:** `GS-05`, `GS-06`, `GS-07`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/cv-studio/live-cv-studio-pane.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/cv-studio/paper-cv-sheet.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/cv-studio/cv-export-toolbar.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/cv-studio/cover-outreach-panel.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/cv-studio/answer-vault-panel.tsx`
- **Off-Limits Files:** `apps/web/src/components/workspace-studio/*`, `apps/web/src/app/(app)/studio/**`.
- **Implementation Steps:**
  1. `live-cv-studio-pane.tsx` (`<= 195` LOC): Accepts `{ activeLoop: ProfileLoop; selectedJob: PortalJob | null; isGuestPeek?: boolean }`.
     - Computes `packet = restitchCvForJob(baseCv, activeLoop, effectiveJob)`, `archetype = resolveCvArchetype(effectiveJob.countryCode, selectedArchetype)`, `atsReport = evaluateCompiledCvAts(...)`, and `coverDraft = draftCoverAndRecruiterNote(...)`.
     - Top segmented switcher: **`Live CV Sheet`** · **`Cover Letter & DM`** · **`Answer Vault`**.
     - Format & Theme bar: Archetype dropdown (`Auto (${archetype.label})` + all 8 archetypes) + Theme pills (`Jake's Classic` | `Modern Minimal` | `Executive`) + live `ATS Parse ${atsReport.score}/100 · ${atsReport.estimatedPages}/${atsReport.maxPages} pg ${archetype.paperSize.toUpperCase()}` badge.
  2. `paper-cv-sheet.tsx` (`<= 210` LOC): Renders the realistic crisp white paper sheet (`bg-white text-zinc-900 shadow-lg rounded-sm border border-zinc-200 p-6`) reflecting exact regional consensus:
     - Shows/hides `Personal Profile` / `Executive Summary` per `archetype.showSummary` & `summaryHeading`.
     - Places Technical Skills top vs bottom per `archetype.skillsPosition`.
     - Shows optional regional compliance strip (`Work Rights`, `Notice Period`, `CEFR Languages`) + optional top-end Photo Slot box when `archetype.allowPhoto && answerVault.showPhotoPlaceholder`.
     - Highlights JD-matched keywords subtly and renders `Referees: Available upon request` on `oceania_a4`.
  3. `cv-export-toolbar.tsx` (`<= 165` LOC): Working 1-click exports:
     - **`Save PDF`** (opens compiled `compilePrintHtmlCv()` in a clean hidden iframe / print window and triggers `print()` with exact `@page` A4/Letter sizing!),
     - **`Download .DOCX`** (`POST /api/public/export-docx`),
     - **`Download LaTeX (.tex)`** (`Blob` from `compileLatexCv()`),
     - **`Download .MD`** (`Blob` from `compileMarkdownCv()`).
  4. `cover-outreach-panel.tsx` (`<= 145` LOC): Displays tailored Cover Letter + 70-word Hiring-Manager Cold Note with 1-click `Copy` buttons & `.txt` download.
  5. `answer-vault-panel.tsx` (`<= 165` LOC): Edits `state.answerVault` (`workAuthorizationSummary`, `noticePeriodLabel`, `compensationExpectation`, `linkedinUrl`, `githubUrl`, `cefrLanguagesSummary`, `showPhotoPlaceholder`, plus custom Q&A pairs) persisted automatically for all future applications.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-12` — Global Shell Upgrade, Borderless Portal/Profile Pickers, Honest Labels & Follow-Up CRM
- **Wave:** `Wave B` (Parallel)
- **Blocked By:** `GS-05`, `GS-06`, `GS-07`
- **Owned Files:**
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/app-sidebar.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/app-topbar.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/shell/new-loop-modal.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/jobs-portal/portal-filter-bar.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/profiles/loop-studio-panel.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/applied-board.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/applied/application-drawer.tsx`
- **Off-Limits Files:** `apps/web/__tests__/*` (keep all existing 5-tab test assertions green!).
- **Implementation Steps:**
  1. Keep the 5 core nav tabs in `app-sidebar.tsx` (`Autopilot`, `Jobs Portal`, `Applied`, `My Profiles & CVs`, `Settings` so existing `autopilot-command.test.tsx` passes!) AND add a prominent **`Open 3-Pane Studio`** launch button (`/studio`) at the top of the sidebar & in `app-topbar.tsx`!
  2. Replace hardcoded 8-country arrays in `portal-filter-bar.tsx`, `new-loop-modal.tsx`, and `loop-studio-panel.tsx` with `<GlobalLocationPicker />` and `<CurrencySelector />` so any country, macro-region, or currency worldwide works seamlessly across every screen!
  3. Add Cover Letter preview / `.tex` export button into `application-drawer.tsx` and Follow-Up Nudge pill (`"Follow up recommended"` on applications in `Applied` / `Screening`) in `applied-board.tsx`.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && pnpm --filter @ja/web test && node infra/scripts/check-invariants.mjs
  ```

---

### Wave C — Studio Assembly, Extension Quick-Fill Handshake & Full Behavioral Gate

#### Ticket `GS-13` — Wire `/studio` 3-Pane Route & Chrome Extension `postMessage` Quick-Fill Bridge (Wave C1)
- **Wave:** `Wave C1`
- **Blocked By:** `GS-08`, `GS-09`, `GS-10`, `GS-11`, `GS-12`
- **Owned Files:**
  - REPLACE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/app/(app)/studio/page.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/src/components/workspace-studio/three-pane-studio.tsx`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/lib/autopilot-companion.ts`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/lib/packet-bridge.ts`
  - EDIT `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/extension/__tests__/autopilot-companion.test.ts`
- **Off-Limits Files:** `apps/web/src/app/(app)/studio/[docId]/page.tsx`, `apps/extension/__tests__/{zero-submit,apply-gate}.test.ts` (**ZERO** `.click(`, `.submit(`, or `requestSubmit(` in `apps/extension/`!).
- **Implementation Steps:**
  1. Create `three-pane-studio.tsx` (`<= 140` LOC): Responsive 3-pane desktop grid (`lg:grid-cols-[250px_minmax(340px,1fr)_430px]`) + clean mobile segmented pane switcher (`Profiles | Jobs | CV Studio`), binding `<ProfilesTrackPane />` (`GS-10`) + `<SuitabilityFeedPane />` (`GS-10`) + `<LiveCvStudioPane />` (`GS-11`) with shared `selectedLoop` & `selectedJobId` state (`<50ms` instant client transitions!) + `isGuestPeek` read from `process.env.NEXT_PUBLIC_GUEST_PEEK_GATE === 'true'` or `?peek=1`.
  2. Wire `(app)/studio/page.tsx` (`<= 30` LOC) to render `<ThreePaneStudio />`.
  3. Create `apps/extension/lib/packet-bridge.ts` (`<= 130` LOC) & update `autopilot-companion.ts`: validate incoming `JA_STAGE_APPLICATION_PACKET` payloads (origin check, schema validation, honeypot filter) and map `BaseCvProfile` + `RestitchedCvPacket` + `AnswerVault` (`linkedinUrl`, `githubUrl`, `portfolioUrl`, `noticePeriodLabel`, `workAuthorizationSummary`, `compensationExpectation`, `screeningQa`) onto semantic ARIA/label form fields without ever invoking submit controls.
- **Verification Command:**
  ```bash
  pnpm --filter @ja/extension typecheck && pnpm --filter @ja/extension lint && pnpm --filter @ja/extension test && pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint && node infra/scripts/check-invariants.mjs
  ```

#### Ticket `GS-14` — Full Behavioral, Fabrication-Eval, Global-Reach, 3-Pane Studio, A11y/RTL & Production Build Gate (Wave C2)
- **Wave:** `Wave C2` (Final Release Gate)
- **Blocked By:** `GS-13`
- **Owned Files:**
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/global-studio-v3/three-pane-studio.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/global-studio-v3/global-borderless.test.tsx`
  - CREATE `/Users/vishnuvardhanmedara/jobsautopilot.co/apps/web/__tests__/global-studio-v3/cv-templates-export.test.ts`
- **Off-Limits Files:** Only touch production code if fixing a genuine test/build/a11y defect uncovered by the gate.
- **Implementation Steps:**
  1. `three-pane-studio.test.tsx`: Render `<ThreePaneStudio />` inside `<AutopilotProvider>`:
     - Assert that when a user has only 1 active profile, Pane 1 renders at least 3 **Suggested Adjacent Profiles**.
     - Assert clicking a different profile in Pane 1 dynamically updates Pane 2's ranked job feed AND Pane 3's live CV headline/sheet.
     - Assert clicking a job in Pane 2 updates Pane 3's Cover Letter & CV regional archetype, and passes `vitest-axe` in both `dir="ltr"` and `dir="rtl"`.
  2. `global-borderless.test.tsx`: Verify `<GlobalLocationPicker />` searches and selects countries outside the old 8-country list (`Brazil`, `Japan`, `Nigeria`, `Poland`, `Canada`, `Worldwide`) plus custom city tags, and `<CurrencySelector />` selects `BRL`, `JPY`, `CAD`, `EUR`, `PLN`.
  3. `cv-templates-export.test.ts`: Test `GET /api/public/cv/templates` across `tex`, `html`, and `docx` formats (`200 OK`, non-empty valid content, escaped LaTeX characters).
  4. Run the **Complete End-to-End Monorepo + Python + Fabrication Eval + Production Build Gate** below.
- **Verification Command:**
  ```bash
  node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build
  ```

---

## 6. Copy-Paste Master Prompts for Dispatching Your Parallel BURST Agents

### 6.1 Universal System Prompt (Give to Every Worker Agent)
```text
You are executing a single assigned ticket from Docs/MASTER_BLUEPRINT/06-GLOBAL-STUDIO-V3-BURST-SPEC.md in /Users/vishnuvardhanmedara/jobsautopilot.co.
Read CLAUDE.md and your exact Ticket section in Docs/MASTER_BLUEPRINT/06-GLOBAL-STUDIO-V3-BURST-SPEC.md before writing code.
NON-NEGOTIABLE RULES:
1. Create/Edit ONLY the files listed under Owned Files for your ticket. Never modify Off-Limits Files.
2. Keep every source file <= 240 raw lines and every function <= 35 lines (hard CI limits: 300 lines/file, 40 lines/fn).
3. TypeScript strict mode: explicit return types on every exported function, zero `any`.
4. 100% logical Tailwind utilities (ms-*, me-*, ps-*, pe-*, start-*, end-*, border-s, border-e, text-start, text-end). Zero physical left/right utilities.
5. Never hardcode an 8-country restriction in UI; use @ja/core/country Global Atlas & GlobalLocationPicker.
6. Never use scope-inflating verb swaps, [Loop] bracket tags inside CV text, client x-ja-platform-role headers, or fake "Auto-applied 24/7" claims.
7. Run your ticket's exact Verification Command and fix any error until it exits 0.
```

### 6.2 Exact Parallel Wave Launch Sequence

1. **Wave A0 (1 Gatekeeper Agent):**
   - Dispatch `GS-01` -> wait for green `@ja/core` tests.
2. **Wave A1 (2 Parallel Security & Verifier Agents):**
   - Dispatch `GS-02` + `GS-04` simultaneously -> wait for 160-case fabrication eval (`0.0%` leak) & admin security tests green.
3. **Wave A2a (1 Core Tailoring Agent):**
   - Dispatch `GS-03` -> wait for scope-safe restitcher, role-expander & cover-drafter tests green.
4. **Wave A2b (3 Parallel Compiler, Live-Feed & Input Agents):**
   - Dispatch `GS-05` + `GS-06` + `GS-07` simultaneously (zero overlapping files).
5. **Wave B (5 Concurrent Silicon Valley UI Agents — Maximum Burst Speed):**
   - Dispatch `GS-08` + `GS-09` + `GS-10` + `GS-11` + `GS-12` **all 5 in parallel** (100% disjoint directories, zero `tsc` race conditions).
6. **Wave C (Final Assembly, Extension Handshake & Full Behavioral Gate):**
   - Dispatch `GS-13`, then `GS-14` -> confirm full Turbo + Python + 160-case Fabrication Eval + Next.js Production Build exits `0`.
