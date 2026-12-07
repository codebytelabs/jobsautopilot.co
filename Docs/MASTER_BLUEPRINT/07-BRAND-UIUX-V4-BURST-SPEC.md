# JobsAutopilot (`jobsautopilot.co`) — Brand Identity, Logo, Design Tokens & UI/UX v4 Burst Execution Spec (`BU-01`..`BU-10`)

> **Document ID:** `MASTER_BLUEPRINT/07-BRAND-UIUX-V4-BURST-SPEC`  
> **Version:** `v4.0` (Measured Brand System · Audited UI/UX · Blind Burst-Dev Contract)  
> **Date:** December 2026  
> **Precedes:** Execution Wave `BU-01`..`BU-10` under PMO Command & Control (`gates/bu-v4/`)  
> **Builds Upon:** `03-UIUX-DESIGN-SYSTEM.md`, `05-AUTOPILOT-V2-BURST-SPEC.md`, `06-GLOBAL-STUDIO-V3-BURST-SPEC.md`  
> **Scope Boundary:** Visual identity, `<BrandLogo />` SVG/PNG asset pipeline, unified OKLCH tokens, semantic telemetry color-coding, Navigation IA & Website chrome, Light/Dark zero-FOUC theme persistence, `Calm`↔`Command` density + `Cmd+K` switcher, `/tools/*` unified layout, `/offers` + `/career` polish, and Chrome Extension icon/HUD alignment. Authentication UI and billing paywalls stay deferred in `Docs/PRE-BETA-PENDING.md`.

---

## Execution Contract for PMO & Parallel `burst-dev` Agents

Every ticket (`BU-01`..`BU-10`) MUST obey the repository hard invariants:
1. **File & Function Size Limits:** Every modified or created source file (`*.ts`, `*.tsx`, `*.css`) MUST stay `<= 240` raw lines (`300` max hard limit; target `<= 240`) and every function `<= 40` lines with shallow nesting. Split helpers cleanly when approaching `220` lines.
2. **Strict TypeScript:** Zero `any`, explicit return types on exported functions, clean Zod validation on trust boundaries.
3. **100% Logical CSS (RTL-Safe):** Zero physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `border-l-*`, `border-r-*`, `text-left`, `text-right`) outside pure coordinate math or physical print sheets explicitly preserving paper rules. Use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`.
4. **WCAG 2.2 AA Contrast & Button Tokens:** Never pair `bg-cobalt` with `text-surface` or `text-white` directly (since `--signal-cobalt` flips light `#6097FD` in Dark Mode!). Always use **`bg-cobalt-btn text-ink-on-cobalt`** on solid primary CTA buttons, and **`text-cobalt`** / **`border-cobalt`** on outlines, badges, and focus rings.
5. **HITL Extension & Security Safety:** Zero `.click()`, `.submit()`, or `requestSubmit()` on employer ATS Submit buttons inside `apps/extension/`. Zero hardcoded credentials/tokens.
6. **File Ownership Isolation:** Each `burst-dev` agent modifies **ONLY** its `Owned Files` list. Cross-ticket imports depend strictly on the DAG wave schedule.

```mermaid
flowchart TD
  subgraph WA0["Wave A0 — Foundation Tokens & Brand Mark (Parallel)"]
    BU01["BU-01: Unified OKLCH Tokens<br/>& Semantic Telemetry Matrix"]
    BU02["BU-02: BrandLogo SVG Component<br/>& App/OG/PWA Icons"]
  end

  subgraph WA1["Wave A1 — Theme, Density & Navigation Chrome (Parallel)"]
    BU03["BU-03: Zero-FOUC Theme Init,<br/>Calm↔Command Toggle & Cmd+K"]
    BU04["BU-04: Marketing & Tools Layouts,<br/>Sidebar/Topbar Deduplication"]
  end

  subgraph WB["Wave B — Page-by-Page Surface Polish (Parallel)"]
    BU05["BU-05: Marketing Landing (/)<br/>& Split Hero Line-Budget Refactor"]
    BU06["BU-06: 3-Pane Studio (/studio)<br/>Pasteboard & Export Chrome"]
    BU07["BU-07: Autopilot, Jobs, Applied,<br/>Profiles & Onboarding Semantic Color"]
    BU08["BU-08: Tools Empty States,<br/>Offers & Career Hub Polish"]
  end

  subgraph WC1["Wave C1 — Extension Visual Parity"]
    BU09["BU-09: Chrome MV3 PNG Icons<br/>& Flight-Instrument Shadow HUD"]
  end

  subgraph WC2["Wave C2 — Contrast Tests, QA & Ledger Lock"]
    BU10["BU-10: WCAG Contrast Tests,<br/>IA Tests, Browser QA & GATES.md"]
  end

  BU01 --> BU03
  BU01 --> BU04
  BU02 --> BU04
  BU02 --> BU09
  BU01 --> BU09
  BU03 --> BU05
  BU03 --> BU06
  BU03 --> BU07
  BU04 --> BU05
  BU04 --> BU06
  BU04 --> BU07
  BU04 --> BU08
  BU05 --> BU10
  BU06 --> BU10
  BU07 --> BU10
  BU08 --> BU10
  BU09 --> BU10
```

---

## Section 1 — Vision Parity, `/code-review` & `/design-review` Audit Ledger (`Declared vs. Live`)

### 1.1 Product Vision Parity Assessment (`94%` Functional Vision Shipped)

Comparing committed master docs (`00-EXECUTIVE-INDEX.md` .. `06-GLOBAL-STUDIO-V3-BURST-SPEC.md` and `Docs/PRE-BETA-PENDING.md`) against live verified runtime (`commit 5a2b240` on `main`):

| Product Pillar | Target Vision | Live Verified Status | Gap Remaining for v4 |
| :--- | :--- | :--- | :--- |
| **Borderless Global Engine** | Any country, city, currency, regional CV archetype | **100%** (`249` ISO countries, `10` macro-regions, `32+` currencies, `formatSalaryFloor`, `8` CV archetypes) | Surface Global Tools & Offers cleanly in main nav |
| **Truth-First Tailoring & Eval** | Zero fabricated skills/employers/metrics; grounded bullets | **100%** (`160`-case adversarial eval = `0.0000` leak rate; `FIELD_RECALL_PCT = 100.00`) | Unify fit score & provenance chip color grammar across panes |
| **Spatial 3-Pane Studio** | Profiles · Live Suitability Feed · Paper CV + Exports | **95%** (`DOCX`, `TEX`, `HTML`/Print PDF, `MD` + `Answer Vault` fit at `1280px` & `390px`) | Needs sunken paper pasteboard contrast + active `/studio` nav state |
| **Multi-Board Discovery & CRM** | Live ATS polling (`24` boards) + Kanban + Stage Drawer | **95%** (`288` live ATS jobs fetched; Kanban + Drawer + `Run Cycle`) | Unify fit & pipeline stage color badges (`Emerald` vs `Cobalt` vs `Plum`) |
| **Brand Identity & Design System** | *Archival Vellum × Flight Instrument*, distinct geometric mark, `Calm`↔`Command` | **58%** (Token split between `packages/ui` & `apps/web`; dot placeholder logos; orphan `/tools/*`; dark button contrast inversion) | **Primary target of `BU-01`..`BU-10`** |
| **Auth & Paid Subscriptions** | Better Auth login + Postgres multi-device + Stripe/Razorpay | **Deferred (`0%` UI by design)** per `Docs/PRE-BETA-PENDING.md` | Intentionally excluded until public Beta |

### 1.2 `/code-review` Technical Audit Findings

- **CRITICAL (`0`):** `node infra/scripts/check-invariants.mjs` → `INVARIANTS: PASS`; `node infra/scripts/check-banned-deps.mjs` → `BANNED_DEPS: 0`; zero `.click()`/`.submit()` calls in `apps/extension/`; zero secrets committed.
- **HIGH-1 — CSS Token Split & Button Text Inversion:**
  - `packages/ui/src/styles/tokens.css` (`247` lines) already defines `--bg-elevated`, `--bg-sunken`, `--ink-on-cobalt`, `--signal-cobalt-btn`, `--signal-*-border`, `--elev-1..4`, and `[data-density="calm" | "command"]` variables.
  - `apps/web/src/app/globals.css` (`116` lines) ignores `packages/ui/src/styles/tokens.css` and maintains a smaller duplicate `:root` / `[data-theme='dark']` block missing `--signal-cobalt-btn` and `--ink-on-cobalt`.
  - Consequence: Components use `bg-cobalt text-surface`. In Dark Mode, `--signal-cobalt` (`oklch(0.676)` light blue) pairs with `--bg-surface` (`oklch(0.191)` near-black), creating dark text inside bright blue CTA buttons instead of luminous white on calibrated button cobalt (`#2559DC` / `#F9FAFC` at `5.67:1`).
- **MEDIUM-1 — Theme FOUC & Duplicated `localStorage` Hook:**
  - `apps/web/src/app/layout.tsx` hardcodes `data-theme="dark"` in HTML before JS hydration, causing a dark-to-light flash for light-mode users.
  - Both `apps/web/src/components/shell/theme-toggle.tsx` and `apps/web/src/components/marketing/marketing-navbar.tsx` duplicate `ja_theme` storage read/write effects independently.
- **MEDIUM-2 — Missing Brand Icons, OpenGraph & Extension Manifest Icons:**
  - `apps/web/public/` and `apps/extension/public/` do not exist. There are zero `icon.svg`, `apple-icon.tsx`, `opengraph-image.tsx`, `manifest.ts`, or `apps/extension/wxt.config.ts` `manifest.icons` entries.
- **MEDIUM-3 — Soft Line Ceiling Breach:**
  - `apps/web/src/components/marketing/hero-autopilot.tsx` sits at `262` lines (above our `<= 240` line target).
- **MEDIUM-4 — Unstyled Secondary Pages & Missing Tool Empty State:**
  - `apps/web/src/app/(app)/offers/page.tsx` and `apps/web/src/app/(app)/career/page.tsx` render unstyled raw HTML elements.
  - `/tools/visa-checker` renders zero guidance text when `matches.length === 0`.

### 1.3 `/design-review` & Brand Audit Scorecard (`19 / 30` Live)

| Brand & UX Dimension | Live Score | Live Production Evidence & Defect |
| :--- | :---: | :--- |
| **Positioning Clarity** | `4.0 / 5` | Strong Split Hero + Regional CV proof; diluted by unbranded `/tools/*` black screens |
| **Visual Identity Consistency** | `2.0 / 5` | 3 conflicting logos: green glowing dot (`marketing-navbar.tsx:99`), blue flat dot (`app-sidebar.tsx:91`), rainbow-ish CSS gradient banner (`apps/extension/ui/hud.css:20`) |
| **Messaging Consistency** | `4.0 / 5` | Honest zero-fabrication framing holds across `/`, `/onboarding`, `/studio`, `/autopilot` |
| **Voice & Tone** | `4.0 / 5` | Crisp telemetry copy; minor stray `"Open Workspace"` / unstyled headers on legacy routes |
| **Audience Alignment** | `2.5 / 5` | `Calm` vs `Command` density variables exist in `@ja/ui` but have **no toggle** or `Cmd+K` launcher in live chrome |
| **Competitive Differentiation** | `2.5 / 5` | Telemetry colors collide (`94%` fit renders blue in `/studio` vs green in `/applications`); dark CTA contrast inverts; duplicate `"Open 3-Pane Studio"` CTA in sidebar + topbar |

---

## Section 2 — Competitor Brand Research & Whitespace Strategy

### 2.1 Category Landscape Matrix

| Competitor | Visual Signature | Core Metaphor | Category Weak Spot JobsAutopilot Exploits |
| :--- | :--- | :--- | :--- |
| **Simplify** (`simplify.jobs`) | Indigo/violet gradients, glowing orbs, playful youth cards | Extension Copilot Overlay | Feels student-oriented; extension sidebar grows cluttered behind paywalls |
| **Teal** (`tealhq.com`) | Crisp white + navy + mint teal | CRM Spreadsheet Grid | Dense table fatigue; tailoring analysis lives separated from pipeline cards |
| **Jobright** (`jobright.ai`) | Dark slate + cyan neon gradients | Chat-First AI Wrapper | Generic AI-wrapper glow; abrupt credit walls interrupt workflows |
| **AIApply** (`aiapply.co`) | Saturated blue/violet conversion buttons | Automated Blast Wizard | Carries "mass-apply spam" employer stigma; low audit trust before submission |
| **Huntr** (`huntr.co`) | Warm light neutrals + coral tags | Trello-Style Kanban Tracker | Tailoring feels bolted on as a separate screen rather than a single Spatial Studio |

### 2.2 Whitespace Strategy: **"Archival Vellum × Flight Instrument"**

JobsAutopilot refuses both **"Neon AI Bot Hype"** (Simplify/AIApply/Jobright) and **"Dense Enterprise Spreadsheet"** (Teal). Instead, it claims the high-craft intersection of **Linear / Raycast** (surgical keyboard-driven dark/light cockpit chrome) and **Stripe / Read.cv** (warm unbleached physical paper documents & tabular archival provenance):

- **Light Mode (`Archival Vellum`):** Warm `#FAF9F6` gallery paper background framing pure `#FFFFFF` resume sheets (`border: 1px solid #DFDCD5`), deep ink `#10131B` (`Newsreader` editorial display headlines paired with `Geist` UI & `JetBrains Mono` telemetry).
- **Dark Mode (`Cockpit Obsidian`):** Low-glare `#090C10` flight-deck canvas (`1px` subtle elevation hairlines `#283040` instead of muddy drop shadows), while **keeping physical CV paper surfaces (`PaperCvSheet`) crisp white (`#FFFFFF` / `#111318`) inside a sunken pasteboard (`#06080C`)** so recruiters' exact print appearance never inverts or distorts.
- **Anti-AI-Slop Rules:** Zero purple-pink gradients, zero 4-point AI sparkles (`✨`), zero paper-plane/rocket/briefcase-checkmark cliché icons, `92%` quiet neutral surfaces + `8%` strict semantic telemetry signals.

---

## Section 3 — Measured Brand Identity, Logo SVG Geometry & Typography

### 3.1 Three Evaluated Geometric Directions (`100×100` Grid, Zero Strokes, Zero `<text>`)

Visual proof sheet: `/Users/vishnuvardhanmedara/.gemini/antigravity/brain/dcaadc42-a1f6-46a7-9252-6d8c79c4de9c/brand_v4_logo_sheet.png`.

1. **Direction A — `Flight Director Delta` (`RECOMMENDED / DEFAULT`)**:
   - *Visual Mechanism:* An ascending `45°` aviation Flight-Director delta wing (`NE` autopilot trajectory / stylized `A`) launching above a solid Truth-Ledger cornerstone datum (`J`/document baseline), separated by an `8–12` unit negative-space verification channel. Works cleanly at `16px` favicon without strokes, halos, or gradients.
   - *Primary Paths (`viewBox="0 0 100 100"`):*
     - Wing (`data-color="cobalt"`): `M14 52 L86 14 L66 86 L48 86 L60 42 L14 68 Z`
     - Truth Datum (`data-color="emerald"` in dual-tone, `currentColor` in monochrome): `M14 76 L38 64 L38 86 L14 86 Z`
   - *Optical Small Cut (`size <= 20px` — widened negative-space gutter for crisp subpixel survival):*
     - Wing (`data-color="cobalt"`): `M12 50 L88 12 L68 88 L48 88 L60 42 L12 66 Z`
     - Truth Datum (`data-color="emerald"`): `M12 76 L34 66 L34 88 L12 88 Z`
2. **Direction B — `Parallel Role Loops`**:
   - *Visual Mechanism:* Twin interlocked `45°` stadium tracks symbolizing parallel regional Role Loops executing concurrently.
   - *Paths (`viewBox="0 0 100 100"`):*
     - Top Track (`data-color="cobalt"`): `M22 46 L52 16 L86 16 L86 32 L58 32 L38 52 L22 52 Z`
     - Bottom Track (`data-color="emerald"`): `M14 84 L14 68 L42 68 L62 48 L78 48 L78 54 L48 84 Z`
3. **Direction C — `Archival Sheet & Seal`**:
   - *Visual Mechanism:* Folded A4/Letter archival frame with a single square `evenodd` cutout enclosing a centered Fact-Lock seal.
   - *Paths (`viewBox="0 0 100 100"`):*
     - Sheet Frame (`data-color="cobalt"`, `fillRule="evenodd"`): `M18 14 L62 14 L82 34 L82 86 L18 86 Z M32 28 L32 72 L68 72 L68 40 L56 28 Z`
     - Fact Seal (`data-color="emerald"`): `M42 44 L58 44 L58 60 L42 60 Z`

> **Default Build Selection:** Build `BU-02` & `BU-09` with **Direction A (`Flight Director Delta`)** as active mark (`markDirection = 'flight_delta'`), while exposing `direction?: 'flight_delta' | 'parallel_loops' | 'archival_seal'` cleanly on `<BrandLogo />` for visual A/B verification or instant switch if requested.

### 3.2 Lockup Architecture, Clear Space & Misuse Rules

- **React API (`packages/ui/src/brand/brand-logo.tsx`):**
  - Props: `variant?: 'mark' | 'lockup' | 'wordmark'` · `tone?: 'brand' | 'mono' | 'inverse'` · `size?: 'sm' | 'md' | 'lg'` (`20px`, `24px`, `32px` icon bounding box) · `showDomain?: boolean` · `direction?: BrandDirection`.
- **Wordmark Typography (`Geist`):** `Jobs` (`font-medium tracking-[-0.02em]`) + `Autopilot` (`font-semibold tracking-[-0.025em]`), optional `.co` badge (`font-mono text-[11px] font-medium text-cobalt`). Never break across two lines.
- **Clear Space & Minimum Size:** Minimum clear space = `0.25 × markHeight` on all 4 logical sides. Digital minimum = `16px` (`symbol_small_svg` optical cut active when `pixelSize <= 20`). Print minimum = `5mm`.
- **Four Strictly Banned Misuses:** (1) Applying multi-stop blur/glow gradients behind the mark; (2) Rotating or horizontally flipping the wing angle away from `NE`; (3) Changing dual-tone Emerald to Amber/Crimson outside alert states; (4) Placing the `.co` suffix above or below the baseline rather than inline-end.

### 3.3 Typographic Hierarchy (Zero Extra Font Downloads — Reuses Preloaded Next Fonts)

| Role | Font Family | Weights & Features | Assigned Surface |
| :--- | :--- | :--- | :--- |
| **UI & Wordmark** | `Geist` (`--font-geist`) | `400`, `500`, `600`, `ss03` | All navigation, forms, buttons, Job Cards, Sidebar, Extension HUD |
| **Editorial Thesis** | `Newsreader` (`--font-newsreader`) | `400`, `500`, `600` (`tracking-[-0.02em]`) | Marketing Hero H1, section display titles, Classic Paper CV names |
| **Telemetry & Ledger** | `JetBrains Mono` (`--font-jetbrains-mono`) | `400`, `500` (`font-variant-numeric: tabular-nums slashed-zero`) | Match scores (`94%`), Fact IDs (`F-014`), Salary floors (`€150k+`), `Cmd+K` hints |
| **RTL Companion** | `IBM Plex Sans Arabic` (`--font-ibm-plex-arabic`) | `400`, `500`, `600`, `700` (`line-height: 1.72`) | Active automatically under `[dir='rtl']` |

---

## Section 4 — Measured OKLCH Design Tokens & Semantic Telemetry Color Matrix

All hex approximations and WCAG 2.2 AA contrast ratios below were verified deterministically against the OKLCH equations:

### 4.1 Surface, Ink & Signal Token Table

| Token Role | Light Mode OKLCH (`Archival Vellum`) | Light Hex & Contrast | Dark Mode OKLCH (`Cockpit Obsidian`) | Dark Hex & Contrast | Usage Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `oklch(0.982 0.004 95.0)` | `#FAF9F6` (base) | `oklch(0.152 0.010 264.0)` | `#090C10` (base) | App background canvas |
| `--bg-surface` | `oklch(1.000 0.000 89.9)` | `#FFFFFF` | `oklch(0.188 0.014 265.0)` | `#10131A` | Cards, sidebars, panes |
| `--bg-subtle` | `oklch(0.956 0.006 95.0)` | `#F2F0EC` | `oklch(0.222 0.018 265.0)` | `#171B24` | Inputs, secondary pills, hover surfaces |
| `--bg-sunken` | `oklch(0.932 0.009 94.0)` | `#EAE7E1` | `oklch(0.132 0.008 262.0)` | `#06080C` | **Studio Pasteboard** framing white `PaperCvSheet` |
| `--ink-primary` | `oklch(0.188 0.016 265.0)` | `#10131B` (`17.61:1`) | `oklch(0.968 0.005 258.0)` | `#F2F5F8` (`16.90:1`) | Headlines, body primary |
| `--ink-secondary` | `oklch(0.410 0.022 264.0)` | `#444A57` (`8.39:1`) | `oklch(0.768 0.020 262.0)` | `#ADB4C1` (`8.88:1`) | Subtitles, secondary labels, nav links |
| `--ink-tertiary` | `oklch(0.505 0.022 263.0)` | `#5E6572` (`5.58:1`) | `oklch(0.642 0.024 263.0)` | `#858D9C` (`5.55:1`) | Metadata, timestamps, input placeholders |
| `--signal-cobalt` | `oklch(0.468 0.215 264.0)` | `#1648D0` (`6.95:1`) | `oklch(0.685 0.162 262.0)` | `#6097FD` (`6.46:1`) | Links, focus rings, active nav bar, good fit |
| `--signal-cobalt-btn` | `oklch(0.468 0.215 264.0)` | `#1648D0` | `oklch(0.515 0.208 264.0)` | `#2559DC` | **Solid CTA button fill ONLY** (`+ --ink-on-cobalt`) |
| `--ink-on-cobalt` | `oklch(0.990 0.002 106.0)` | `#FCFCFA` (`7.11:1`) | `oklch(0.985 0.003 258.0)` | `#F9FAFC` (`5.67:1`) | Text/icons inside solid `bg-cobalt-btn` CTAs |
| `--signal-emerald` | `oklch(0.475 0.115 163.0)` | `#006F49` (`5.88:1`) | `oklch(0.745 0.145 163.0)` | `#38C892` (`8.72:1`) | Verified Fact-Lock, `>= 85%` Fit, Visa Sponsor, Offer |
| `--signal-amber` | `oklch(0.495 0.130 58.0)` | `#964A00` (`6.06:1`) | `oklch(0.795 0.148 76.0)` | `#F2AD3A` (`9.57:1`) | Action Hold, Stretch Fit (`55..69%`), Draft Answer, Skill Bridge |
| `--signal-crimson` | `oklch(0.498 0.188 27.0)` | `#B51B1D` (`6.34:1`) | `oklch(0.710 0.165 23.0)` | `#F77170` (`6.69:1`) | Forbidden Country Field, High Ghost Risk, Sanctioned, Delete |
| `--signal-plum` | `oklch(0.475 0.165 302.0)` | `#6F3DA7` (`6.88:1`) | `oklch(0.755 0.138 302.0)` | `#C099F8` (`8.09:1`) | Active Pipeline Progression (`Screening`, `Interview`) |

### 4.2 Strict Semantic Color-Coding Rules (`semantic-telemetry.ts`)

Every telemetry badge, fit percentage, pipeline column, and provenance pill MUST resolve through `packages/ui/src/tokens/semantic-telemetry.ts`:

- **Match / Fit Tier (`getMatchTone(score)`):**
  - `score >= 85` → `emerald` (`border-emerald-border bg-emerald-tint text-emerald` · label `Strong Fit`)
  - `score >= 70` → `cobalt` (`border-cobalt-border bg-cobalt-tint text-cobalt` · label `Good Fit`)
  - `score >= 55` → `amber` (`border-amber-border bg-amber-tint text-amber` · label `Stretch`)
  - `score < 55` → `neutral` (`border-border bg-surface-subtle text-ink-secondary` · label `Low Fit`)
- **Application Stage (`getStageTone(stage)`):**
  - `discovered | saved` → `neutral`
  - `tailored | auto_applied | submitted` → `cobalt`
  - `needs_review | action_hold` → `amber` (`2px` gate outline `ring-1 ring-amber-ring/40`)
  - `screening | interview` → `plum` (`border-plum-border bg-plum-tint text-plum`)
  - `offer | accepted` → `emerald`
  - `rejected | ghost_high | sanctioned` → `crimson`
- **Truth Provenance (`getProvenanceTone(kind)`):**
  - `verified_fact` → `emerald` · `skill_bridge` → `amber` · `blocked_claim` → `crimson`

---

## Section 5 — Navigation IA, Website Chrome & `Calm`↔`Command` Density Overhaul

```mermaid
flowchart LR
  subgraph BEFORE["Current Navigation Gaps (v3)"]
    B_SIDE["Sidebar: Open 3-Pane Studio + 5 tabs"]
    B_TOP["Topbar: Duplicate Open 3-Pane Studio + No Cmd+K + No Density"]
    B_TOOLS["/tools/*: Orphaned — NO Navbar, NO Logo, NO Footer"]
    B_MOB["MobileBottomNav: Missing /studio completely"]
  end

  subgraph AFTER["Target Navigation IA (v4)"]
    A_MKT["(marketing)/layout.tsx<br/>Navbar + BrandLogo + ThemeToggle<br/>+ ToolsSubnav (/tools/*) + Footer"]
    A_SIDE["AppSidebar<br/>BrandLogo Lockup<br/>Workspace: Studio · Autopilot · Jobs · Applied · Profiles<br/>Utilities: Offers · Free Tools · Settings · Wizard"]
    A_TOP["AppTopbar (Single Purpose)<br/>Master Autopilot Pill<br/>Cmd+K Search/Jump · Calm↔Command Toggle<br/>+ New Loop · Run Cycle (bg-cobalt-btn)"]
    A_MOB["MobileBottomNav (5 Slots)<br/>Studio · Autopilot · Jobs · Applied · Profiles<br/>+ Topbar Quick Settings Link"]
  end

  BEFORE --> AFTER
```

### 5.1 Navigation Contract Rules

1. **Workspace Sidebar (`AppSidebar`) Hierarchy:**
   - Brand header uses `<BrandLogo variant="lockup" size="md" />` inside `<Link href="/">`.
   - **Primary Group (`Workspace`):**
     1. `/studio` (`3-Pane Studio`, icon `LayoutTemplate`)
     2. `/autopilot` (`Autopilot`, icon `Radar`, active loops count + live emerald pulse dot when enabled)
     3. `/jobs` (`Jobs Portal`, icon `Briefcase`, open queue badge)
     4. `/applications` (`Applied`, icon `CheckCircle2`, tracked count badge)
     5. `/profiles` (`My Profiles & CVs`, icon `FileText`)
   - **Secondary Group (`Utilities & Preferences`):**
     6. `/offers` (`Offer Calculator`, icon `Scale`)
     7. `/tools` (`Free Verification Tools`, icon `ShieldCheck`)
     8. `/settings` (`Settings`, icon `Settings`)
   - Footer action button: `Run Setup Wizard` (`/onboarding`).
   - All rows highlight cleanly via `aria-current="page"` + `border-s-2 border-cobalt bg-cobalt-tint text-cobalt`.
2. **Workspace Topbar (`AppTopbar`):**
   - **Remove** the redundant `"Open 3-Pane Studio"` button completely (Studio is now slot 1 in Sidebar and MobileBottomNav).
   - **Add** `<CommandPaletteTrigger />` (`⌘K`) opening a keyboard-first `<CommandPaletteDialog />` (`Studio`, `Autopilot`, `Jobs Portal`, `Applied`, `Profiles & CVs`, `Offers`, `Tools`, `Visa Checker`, `CV Lint`, `Onboarding`, `Settings`, plus instant toggle actions: `Switch Theme`, `Toggle Calm/Command`, `Run Autopilot Cycle`).
   - **Add** `<DensityToggle />` (`Calm` / `Command`, bound to `Cmd+.` / `Ctrl+.`, persists `ja_density` and updates `<html data-density="...">`).
   - **Keep** `MasterAutopilotButton`, `+ New Loop`, `Run Autopilot Cycle` (`bg-cobalt-btn text-ink-on-cobalt`), and `<ThemeToggle />`.
3. **Marketing & Public Tools Unified Chrome (`apps/web/src/app/(marketing)/layout.tsx`):**
   - Renders `<MarketingNavbar />` (with `<BrandLogo variant="lockup" showDomain />`, nav links `How It Works`, `CV Standards`, `3-Pane Studio`, `Free Tools`, `Pricing`, `<ThemeToggle />`, `Open Studio`, `Start`) and `<MarketingFooter />` (with `<BrandLogo />`).
   - Renders `apps/web/src/app/(marketing)/tools/layout.tsx` adding a centered container + `<ToolsSubnav />` across `/tools`, `/tools/visa-checker`, `/tools/ghost-check`, `/tools/cv-lint`, and `/tools/linkedin-audit` so public utilities share consistent navigation, brand header, and light/dark theme toggle.
4. **Root Theme & Density Zero-FOUC (`apps/web/src/app/layout.tsx`):**
   - Pre-hydration inline `<ThemeInitScript />` reads `localStorage.getItem('ja_theme')` (`dark` default) and `localStorage.getItem('ja_density')` (`calm` default on `<1024px`, else stored preference) onto `document.documentElement.dataset.theme` and `dataset.density` before first paint.

---

## Section 6 — Detailed Parallel Burst-Dev Specifications (`BU-01`..`BU-10`)

### Ticket `BU-01` — Unified OKLCH v4 Design Tokens & Semantic Telemetry Matrix
- **Wave:** `A0` · **Depends On:** None
- **Owned Files:**
  - `packages/ui/src/styles/tokens.css`
  - `packages/ui/src/tokens/semantic-telemetry.ts`
  - `packages/ui/src/tokens/index.ts`
  - `packages/ui/src/index.ts`
  - `packages/ui/package.json`
  - `apps/web/src/app/globals.css`
- **Forbidden Files:** Any component under `apps/web/src/components/**`, `packages/core/**`, `services/**`.
- **Exact Implementation Spec:**
  1. Update `packages/ui/src/styles/tokens.css` (`<= 240` lines!) to use exact measured Light (`#FAF9F6` / `#FFFFFF` / `#1648D0` / `#006F49` / `#964A00` / `#B51B1D` / `#6F3DA7`) and Dark (`#090C10` / `#10131A` / `#6097FD` / `#2559DC` / `#38C892` / `#F2AD3A` / `#F77170` / `#C099F8`) OKLCH values from Section 4.1, including `--signal-plum`, `--signal-plum-tint`, `--signal-plum-border`, `--bg-sunken`, and `--density-*` blocks.
  2. Replace duplicate tokens in `apps/web/src/app/globals.css` by importing `@ja/ui/tokens.css` (or exporting `@ja/ui/styles/tokens.css` in `packages/ui/package.json` `exports`) and keeping only web-specific helpers (`.skip-link`, `.paper-sheet-shadow`) cleanly within `<= 90` lines.
  3. Create `packages/ui/src/tokens/semantic-telemetry.ts` (`<= 120` lines) exporting `TelemetryTone = 'neutral' | 'cobalt' | 'emerald' | 'amber' | 'plum' | 'crimson'`, `getMatchTone(score: number)`, `getStageTone(stage: string)`, `getProvenanceTone(kind: 'verified_fact' | 'skill_bridge' | 'blocked_claim')`, and `TONE_BADGE_CLASSES: Record<TelemetryTone, string>`.
- **Gate (`bu-01.md`):**
  - `CHECK: pnpm --filter @ja/ui typecheck && pnpm --filter @ja/ui lint && pnpm --filter @ja/ui test && rg -q "signal-plum" packages/ui/src/styles/tokens.css`
  - `EXPECT: passed`

---

### Ticket `BU-02` — `<BrandLogo />` Component & Web App / OG / PWA Icons
- **Wave:** `A0` · **Depends On:** None
- **Owned Files:**
  - `packages/ui/src/brand/brand-logo.tsx`
  - `packages/ui/src/brand/brand-geometry.ts`
  - `packages/ui/src/brand/index.ts`
  - `apps/web/src/app/icon.svg`
  - `apps/web/src/app/apple-icon.tsx`
  - `apps/web/src/app/opengraph-image.tsx`
  - `apps/web/src/app/manifest.ts`
- **Forbidden Files:** `apps/web/src/app/globals.css`, `apps/web/src/components/**`, `apps/extension/**`.
- **Exact Implementation Spec:**
  1. Create `packages/ui/src/brand/brand-geometry.ts` (`<= 90` lines) holding pure constants for `flight_delta` (primary + small `<=20px` optical polygons), `parallel_loops`, and `archival_seal`, exact `100×100` integer coordinates from Section 3.1.
  2. Create `packages/ui/src/brand/brand-logo.tsx` (`<= 140` lines) implementing `<BrandLogo variant="mark|lockup|wordmark" tone="brand|mono|inverse" size="sm|md|lg" showDomain={false} direction="flight_delta" />`. Never render `<text>` inside `<svg>`; always pair filled `<polygon>` / `<path fillRule="evenodd">` primitives with HTML `<span>Jobs<strong className="font-semibold">Autopilot</strong></span>`. Switch automatically to `symbol_small` polygons when `size === 'sm'` (`20px`). Re-export from `packages/ui/src/index.ts`.
  3. Create `apps/web/src/app/icon.svg` using Direction A (`Flight Director Delta`, `<rect width="100" height="100" rx="22" fill="#090C10"/>` backing tile + `#6097FD` wing + `#38C892` truth datum for universal light/dark browser tab clarity).
  4. Create Next.js `apple-icon.tsx` (`180×180`), `opengraph-image.tsx` (`1200×630` ImageResponse featuring the mark, `"JobsAutopilot.co — Global Truth-First Career OS"`, zero invented claims badge, `#090C10` Cockpit Obsidian card), and `manifest.ts` (`name: 'JobsAutopilot'`, `theme_color: '#090C10'`, `background_color: '#090C10'`).
- **Gate (`bu-02.md`):**
  - `CHECK: pnpm --filter @ja/ui typecheck && node -e "const fs=require('fs');const s=fs.readFileSync('apps/web/src/app/icon.svg','utf8');if(s.includes('<text')||!s.includes('viewBox=\"0 0 100 100\"'))process.exit(1);console.log('ICON_SVG_OK');"`
  - `EXPECT: ICON_SVG_OK`

---

### Ticket `BU-03` — Zero-FOUC Theme Init, `ThemeDensityProvider`, `DensityToggle` & `Cmd+K` Command Palette
- **Wave:** `A1` · **Depends On:** `BU-01`
- **Owned Files:**
  - `apps/web/src/lib/theme/theme-density-script.ts`
  - `apps/web/src/components/shell/theme-toggle.tsx`
  - `apps/web/src/components/shell/density-toggle.tsx`
  - `apps/web/src/components/shell/command-palette.tsx`
  - `apps/web/src/app/layout.tsx`
- **Forbidden Files:** `apps/web/src/components/shell/app-sidebar.tsx`, `apps/web/src/components/shell/app-topbar.tsx`.
- **Exact Implementation Spec:**
  1. Create `apps/web/src/lib/theme/theme-density-script.ts` (`<= 80` lines) exporting `THEME_STORAGE_KEY = 'ja_theme'`, `DENSITY_STORAGE_KEY = 'ja_density'`, React helpers `useSyncedTheme()`, `useSyncedDensity()`, and a tiny side-effect-free `PRE_HYDRATION_INIT_SCRIPT` string (must stay under strict CSP rules — move inline bootstrap into `<Script id="ja-theme-init" strategy="beforeInteractive">` OR apply cleanly without inline `<script>` CSP violations by setting a server-safe cookie helper + `data-theme`/`data-density` client sync cleanly!). **CRITICAL CSP RULE:** Because `apps/web` middleware serves strict CSP without per-request inline nonces on static routes, verify `PRE_HYDRATION` uses Next.js external/cookie header or `middleware.ts` cookie reflection if setting SSR attributes—**NEVER** introduce a new unsigned inline `<script>` that throws CSP console errors! Specifically: read `ja_theme` & `ja_density` cookies in `apps/web/src/app/layout.tsx` OR export shared `useSyncedTheme` / `useSyncedDensity` setting both `document.documentElement.dataset` AND `document.cookie` (`SameSite=Lax; path=/`) alongside `localStorage`! Check if `apps/web/src/app/layout.tsx` making cookies dynamic breaks any static expectation; if keeping `/` static, update both `localStorage` and `document.cookie` in `useSyncedTheme` / `useSyncedDensity` cleanly with zero unsigned inline `<script>`!
  2. Refactor `apps/web/src/components/shell/theme-toggle.tsx` (`<= 55` lines) to reuse `useSyncedTheme()` (`ponytail`: delete duplicate logic).
  3. Create `apps/web/src/components/shell/density-toggle.tsx` (`<= 70` lines) toggling `calm` ↔ `command` with keyboard shortcut `Cmd+.` / `Ctrl+.` (`⌘.` tooltip/label).
  4. Create `apps/web/src/components/shell/command-palette.tsx` (`<= 180` lines) providing `<CommandPaletteTrigger />` and `<CommandPaletteModal />` activated on `Cmd+K` / `Ctrl+K` (or button click), jumping to any of the `10` workspace/tool routes and running instant workspace toggles (`Toggle Theme`, `Toggle Calm/Command`, `Run Autopilot Cycle`). Reuses `lucide-react` + native React modal (`Escape` closes, arrow keys + `Enter` select cleanly, `bg-surface-elevated` border/shadow). Zero new npm packages required!
- **Gate (`bu-03.md`):**
  - `CHECK: pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint`
  - `EXPECT: eslint src next.config.ts`

---

### Ticket `BU-04` — Unified Navigation IA (`AppSidebar`, `AppTopbar`, `(marketing)/layout.tsx`, `<ToolsSubnav />`, `(admin)`/`(org)`)
- **Wave:** `A1` · **Depends On:** `BU-01`, `BU-02`, `BU-03`
- **Owned Files:**
  - `apps/web/src/components/shell/app-sidebar.tsx`
  - `apps/web/src/components/shell/app-topbar.tsx`
  - `apps/web/src/components/marketing/marketing-navbar.tsx`
  - `apps/web/src/components/marketing/marketing-footer.tsx`
  - `apps/web/src/components/marketing/tools-subnav.tsx`
  - `apps/web/src/app/(marketing)/layout.tsx`
  - `apps/web/src/app/(marketing)/page.tsx`
  - `apps/web/src/app/(marketing)/tools/layout.tsx`
  - `apps/web/src/app/(admin)/layout.tsx`
  - `apps/web/src/app/(org)/org/[slug]/layout.tsx`
- **Forbidden Files:** `apps/web/src/components/workspace-studio/**`, `apps/web/src/components/cv-studio/**`, `apps/web/src/components/onboarding-v2/**`.
- **Exact Implementation Spec:**
  1. Update `MarketingNavbar` and `MarketingFooter` to render `<BrandLogo variant="lockup" showDomain />`, reuse `<ThemeToggle />` from `shell/theme-toggle.tsx`, update primary CTA `Start` to `bg-cobalt-btn text-ink-on-cobalt`, and add `{ href: '/tools', label: 'Free Tools' }` to `NAV_ANCHORS`.
  2. Create `apps/web/src/app/(marketing)/layout.tsx` wrapping `<MarketingNavbar />` + `<main id="main-content">{children}</main>` + `<MarketingFooter />`, and simplify `apps/web/src/app/(marketing)/page.tsx` so sections sit cleanly inside that layout without double navbar/footer!
  3. Create `apps/web/src/components/marketing/tools-subnav.tsx` + `apps/web/src/app/(marketing)/tools/layout.tsx` giving `/tools` and `/tools/*` a clean editorial page wrapper (`mx-auto max-w-4xl px-4 py-10 sm:px-6`) and pill navigation across all 4 tools.
  4. Update `AppSidebar`: replace raw cobalt circle dot with `<BrandLogo variant="lockup" showDomain />`, make `MAIN_NAV_TABS` cover `Studio (/studio)`, `Autopilot (/autopilot)`, `Jobs Portal (/jobs)`, `Applied (/applications)`, `My Profiles & CVs (/profiles)` (putting `/studio` in `MobileBottomNav` as slot 1!), and add `UTILITY_NAV_LINKS` (`Offers`, `Free Tools`, `Settings`) above the footer `Run Setup Wizard` link.
  5. Update `AppTopbar`: remove duplicate `"Open 3-Pane Studio"` button; mount `<CommandPalette />`, `<DensityToggle />`, `+ New Loop`, `Run Autopilot Cycle` (`bg-cobalt-btn text-ink-on-cobalt`), and `<ThemeToggle />`.
  6. Update `(admin)/layout.tsx` & `(org)/org/[slug]/layout.tsx` headers to render `<BrandLogo variant="mark" size="sm" />` beside console titles + `<Link href="/studio">Back to Workspace</Link>`.
- **Gate (`bu-04.md`):**
  - `CHECK: pnpm --filter @ja/web typecheck && pnpm --filter @ja/web lint`
  - `EXPECT: eslint src next.config.ts`

---

### Ticket `BU-05` — Marketing Landing (`/`): Line-Budget Refactor & Contrast Polish
- **Wave:** `B` · **Depends On:** `BU-03`, `BU-04`
- **Owned Files:**
  - `apps/web/src/components/marketing/hero-autopilot.tsx`
  - `apps/web/src/components/marketing/hero-paper-morph.tsx`
  - `apps/web/src/components/marketing/cv-standards-explorer.tsx`
  - `apps/web/src/components/marketing/bento-capabilities.tsx`
  - `apps/web/src/components/marketing/pricing-section.tsx`
  - `apps/web/src/components/marketing/live-pipeline-demo.tsx`
- **Forbidden Files:** `apps/web/src/components/shell/**`, `apps/web/src/components/workspace-studio/**`.
- **Exact Implementation Spec:**
  1. Refactor `hero-autopilot.tsx` (`262` → `<= 220` lines) by extracting small subcomponents cleanly or moving CTA/region config helpers into `hero-cv-upload.ts` (`100` lines currently).
  2. Replace every `bg-cobalt text-surface` CTA across landing sections (`hero-autopilot.tsx`, `cv-standards-explorer.tsx`, `pricing-section.tsx`) with `bg-cobalt-btn text-ink-on-cobalt` so dark and light CTA buttons maintain `5.67:1+` contrast.
  3. Frame `<HeroPaperMorph />` inside an isolated sunken pasteboard (`bg-surface-sunken border-border-strong p-4 rounded-2xl`) around the physical white `#FFFFFF` resume preview card so Paper Morph reads unmistakably as real print paper in both `Archival Vellum` and `Cockpit Obsidian`.
- **Gate (`bu-05.md`):**
  - `CHECK: node -e "const fs=require('fs');const l=fs.readFileSync('apps/web/src/components/marketing/hero-autopilot.tsx','utf8').split(/\r?\n/).length;if(l>240)process.exit(1);console.log('HERO_LINES='+l);" && pnpm --filter @ja/web test -- --run __tests__/autopilot-v2/marketing-landing.test.tsx`
  - `EXPECT: HERO_LINES=`

---

### Ticket `BU-06` — Spatial 3-Pane Studio (`/studio`): Sunken Pasteboard & Semantic Match Contrast
- **Wave:** `B` · **Depends On:** `BU-03`, `BU-04`
- **Owned Files:**
  - `apps/web/src/components/workspace-studio/three-pane-studio.tsx`
  - `apps/web/src/components/workspace-studio/profiles-track-pane.tsx`
  - `apps/web/src/components/workspace-studio/suitability-feed-pane.tsx`
  - `apps/web/src/components/workspace-studio/feed-filters-bar.tsx`
  - `apps/web/src/components/workspace-studio/skill-bridge-bar.tsx`
  - `apps/web/src/components/cv-studio/live-cv-studio-pane.tsx`
  - `apps/web/src/components/cv-studio/paper-cv-sheet.tsx`
  - `apps/web/src/components/cv-studio/cv-export-toolbar.tsx`
  - `apps/web/src/components/cv-studio/cover-outreach-panel.tsx`
  - `apps/web/src/components/cv-studio/answer-vault-panel.tsx`
- **Forbidden Files:** `apps/web/src/components/marketing/**`, `apps/web/src/components/shell/**`.
- **Exact Implementation Spec:**
  1. Style match score badges inside `suitability-feed-pane.tsx` using `getMatchTone(score)` from `@ja/ui` (`>=85` Emerald, `70..84` Cobalt, `55..69` Amber) so `94%` reads identically across `/studio`, `/jobs`, and `/applications`.
  2. Frame `<PaperCvSheet />` inside a subtle sunken pasteboard wrapper (`rounded-xl bg-surface-sunken p-3`) in `live-cv-studio-pane.tsx`, keeping the `#FFFFFF` sheet (`shadow-modal`) crisp in Dark Mode.
  3. Replace all `bg-cobalt text-surface` buttons across Studio panes (`cv-export-toolbar.tsx`, `suitability-feed-pane.tsx`, `live-cv-studio-pane.tsx`, `three-pane-studio.tsx`) with `bg-cobalt-btn text-ink-on-cobalt`. Ensure all modified files stay `<= 240` lines and preserve `1280×800` zero horizontal clipping.
- **Gate (`bu-06.md`):**
  - `CHECK: pnpm --filter @ja/web test -- --run __tests__/global-studio-v3/three-pane-studio.test.tsx && pnpm --filter @ja/web typecheck`
  - `EXPECT: three-pane-studio.test.tsx`

---

### Ticket `BU-07` — Core Workspace Surfaces (`/autopilot`, `/jobs`, `/applications`, `/profiles`, `/onboarding`) Semantic Color & CTA Contrast
- **Wave:** `B` · **Depends On:** `BU-03`, `BU-04`
- **Owned Files:**
  - `apps/web/src/components/autopilot/*.tsx`
  - `apps/web/src/components/jobs-portal/*.tsx`
  - `apps/web/src/components/applied/*.tsx`
  - `apps/web/src/components/profiles/*.tsx`
  - `apps/web/src/components/onboarding-v2/*.tsx`
  - `apps/web/src/components/global-inputs/*.tsx`
- **Forbidden Files:** `apps/web/src/components/workspace-studio/**`, `apps/web/src/components/cv-studio/**`, `apps/web/src/components/marketing/**`.
- **Exact Implementation Spec:**
  1. Sweep all primary filled CTA buttons in `autopilot/`, `jobs-portal/`, `applied/`, `profiles/`, `onboarding-v2/`, and `global-inputs/` from `bg-cobalt text-surface` → `bg-cobalt-btn text-ink-on-cobalt`.
  2. Wire `getMatchTone(score)` & `getStageTone(stage)` from `@ja/ui` into `jobs-portal`, `applied-board.tsx`, and `application-drawer.tsx` so `Screening` & `Interview` stages use **Plum (`border-plum-border bg-plum-tint text-plum`)**, `Needs 1-Click` uses **Amber**, `Offer` & `85%+ Match` use **Emerald**, and `Auto-Applied` uses **Cobalt**.
  3. Keep `AppBrand` consistency in `onboarding-wizard.tsx` by rendering `<BrandLogo variant="lockup" size="md" />` + `<ThemeToggle />` in the onboarding header bar so first-time users can also toggle Archival Vellum Light vs Cockpit Obsidian Dark cleanly.
- **Gate (`bu-07.md`):**
  - `CHECK: rg -n "bg-cobalt\b[^\"']*text-surface|text-surface[^\"']*bg-cobalt\b" apps/web/src/components/{autopilot,jobs-portal,applied,profiles,onboarding-v2,global-inputs} || echo "NO_INVERTED_CTA_OK"`
  - `EXPECT: NO_INVERTED_CTA_OK`

---

### Ticket `BU-08` — `/tools/*` Polish & Empty States + Branded `/offers` & `/career` Pages
- **Wave:** `B` · **Depends On:** `BU-03`, `BU-04`
- **Owned Files:**
  - `apps/web/src/components/public/visa-checker-widget.tsx`
  - `apps/web/src/components/public/cv-linter-widget.tsx`
  - `apps/web/src/components/public/ghost-checker-widget.tsx`
  - `apps/web/src/components/public/linkedin-audit-widget.tsx`
  - `apps/web/src/app/(marketing)/tools/**/page.tsx`
  - `apps/web/src/app/(app)/offers/page.tsx`
  - `apps/web/src/app/(app)/career/page.tsx`
  - `apps/web/src/components/career/offer-calculator.tsx`
- **Forbidden Files:** `apps/web/src/app/(marketing)/layout.tsx`, `apps/web/src/components/shell/**`.
- **Exact Implementation Spec:**
  1. Update `/tools/visa-checker` (`visa-checker-widget.tsx`): replace `bg-cobalt text-surface` CTA with `bg-cobalt-btn text-ink-on-cobalt`, and render a clear empty-state message when `hasSearched && matches.length === 0 && !note` (*"No matching registry records found for this query — switch target country or verify employer legal entity name."*).
  2. Apply `bg-cobalt-btn text-ink-on-cobalt` and clean surface framing (`rounded-xl border border-border bg-surface p-6`) across all 4 `/tools/*` widgets and `/tools/page.tsx` hub cards.
  3. Upgrade `/offers/page.tsx`, `offer-calculator.tsx`, and `/career/page.tsx` from bare unstyled `<h1>`/`<ul>` markup into crisp workspace cards with currency labels (`ESTIMATE` amber badge), Newsreader/Geist typography, and `<Link>` action cards.
- **Gate (`bu-08.md`):**
  - `CHECK: pnpm --filter @ja/web test -- --run __tests__/marketing/public-tools.test.tsx && pnpm --filter @ja/web typecheck`
  - `EXPECT: public-tools.test.tsx`

---

### Ticket `BU-09` — Chrome MV3 Extension Icons (`16/32/48/128`) & Flight-Instrument Shadow HUD
- **Wave:** `C1` · **Depends On:** `BU-01`, `BU-02`
- **Owned Files:**
  - `apps/extension/public/icon-16.png`
  - `apps/extension/public/icon-32.png`
  - `apps/extension/public/icon-48.png`
  - `apps/extension/public/icon-128.png`
  - `apps/extension/wxt.config.ts`
  - `apps/extension/ui/hud.css`
  - `apps/extension/ui/shadow-hud.tsx`
  - `apps/extension/entrypoints/sidepanel/main.tsx`
- **Forbidden Files:** `apps/extension/lib/filler.ts`, `apps/extension/src/apply-gate.ts`, `apps/web/**`.
- **Exact Implementation Spec:**
  1. Generate `16×16`, `32×32`, `48×48`, `128×128` PNG assets into `apps/extension/public/` matching Direction A (`Flight Director Delta` on `#090C10` Cockpit Obsidian tile with `#6097FD` wing + `#38C892` truth datum, using `symbol_small` coordinates at `16px` & `32px`), and wire `icons: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' }` in `apps/extension/wxt.config.ts`.
  2. Replace the generic `linear-gradient(135deg, #2563eb, #059669)` in `apps/extension/ui/hud.css` with authentic Archival Vellum (`#FAF9F6` / `#10131B` / `1px solid #DFDCD5`) & Cockpit Obsidian (`@media (prefers-color-scheme: dark)` → `#10131A` / `#F2F5F8` / `1px solid #283040`) solid HUD styling + crisp `<svg viewBox="0 0 100 100">` Direction A mark in `shadow-hud.tsx` and `sidepanel/main.tsx`.
  3. Verify `apps/extension/__tests__/zero-submit.test.ts` and `autopilot-companion.test.ts` continue to pass with `0` submit clicks.
- **Gate (`bu-09.md`):**
  - `CHECK: pnpm --filter @ja/extension typecheck && pnpm --filter @ja/extension lint && pnpm --filter @ja/extension test && node -e "const fs=require('fs');[16,32,48,128].forEach(s=>{const b=fs.readFileSync('apps/extension/public/icon-'+s+'.png');if(b.slice(1,4).toString()!=='PNG')process.exit(1);});console.log('EXT_ICONS_PNG_OK');"`
  - `EXPECT: EXT_ICONS_PNG_OK`

---

### Ticket `BU-10` — Contrast Verification Suite, Navigation IA Tests, Docs Sync & Full Browser QA
- **Wave:** `C2` · **Depends On:** `BU-05`, `BU-06`, `BU-07`, `BU-08`, `BU-09`
- **Owned Files:**
  - `packages/ui/__tests__/brand-contrast.test.ts`
  - `apps/web/__tests__/brand-uiux-v4/navigation-theme.test.tsx`
  - `CLAUDE.md`
  - `gates/bu-v4/GATES.md`
  - `gates/bu-v4/PLAN.md`
  - `gates/bu-v4/bu-01.md`..`bu-10.md`
- **Forbidden Files:** Application implementation files outside test suites, `CLAUDE.md`, and `gates/bu-v4/`.
- **Exact Implementation Spec:**
  1. Write `packages/ui/__tests__/brand-contrast.test.ts` proving mathematically that all OKLCH light & dark tokens satisfy `>= 4.5:1` contrast (including `ink-on-cobalt` on `cobalt-btn`), `<BrandLogo />` renders zero `<text>` inside `<svg>`, switches to `symbol_small` on `size="sm"`, and `semantic-telemetry.ts` maps scores/stages deterministically.
  2. Write `apps/web/__tests__/brand-uiux-v4/navigation-theme.test.tsx` verifying `(marketing)/tools/layout.tsx` includes `MarketingNavbar` + `ToolsSubnav` + `MarketingFooter`, `AppSidebar` renders `/studio` + `<BrandLogo />`, `AppTopbar` has zero duplicate `"Open 3-Pane Studio"` CTA and includes `Cmd+K` trigger + `DensityToggle`.
  3. Update `CLAUDE.md` Section 1 #1 to point to `Docs/MASTER_BLUEPRINT/07-BRAND-UIUX-V4-BURST-SPEC.md` and note `bg-cobalt-btn text-ink-on-cobalt` rule in Section 4.
  4. Run full verification:
     - `node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs`
     - `uv run pytest services/engine/tests -q && uv run python services/engine/app/tailoring/eval_cli.py && uv run pytest services/rendercv-sandbox/tests -q`
     - `pnpm turbo run typecheck lint test && pnpm --filter @ja/web build`
     - `graphify update .`
     - Live `next start -p 3000` interactive Chromium QA across **Light Mode** & **Dark Mode** (`/` Hero + `/tools/visa-checker` + `/studio` sunken paper + `/autopilot` + `/applications` Plum/Emerald badges + `/offers` + `Cmd+K` palette + `Calm`/`Command` toggle + `390×844` mobile + Extension icon files), confirming `0` console/CSP/5xx errors before closing `gates/bu-v4/GATES.md`.
- **Gate (`bu-10.md`):**
  - `CHECK: node infra/scripts/check-invariants.mjs && node infra/scripts/check-banned-deps.mjs && pnpm turbo run typecheck lint test && pnpm --filter @ja/web build && echo "V4_BRAND_UIUX_OK"`
  - `EXPECT: V4_BRAND_UIUX_OK`

---

## Section 7 — Verbatim Code Contracts & Disjoint Ownership Checklists (Blind Burst-Dev Reference)

To eliminate ambiguity when parallel low-reasoning `burst-dev` agents execute Waves `A0`, `A1`, `B`, `C1`, and `C2`, use the exact exported signatures below without renaming symbols or changing file paths.

### 7.1 `packages/ui/src/tokens/semantic-telemetry.ts` Contract (`BU-01`)

```ts
export type TelemetryTone = 'neutral' | 'cobalt' | 'emerald' | 'amber' | 'plum' | 'crimson';

export const TONE_BADGE_CLASSES: Record<TelemetryTone, string> = {
  neutral: 'border-border bg-surface-subtle text-ink-secondary',
  cobalt: 'border-cobalt-border bg-cobalt-tint text-cobalt',
  emerald: 'border-emerald-border bg-emerald-tint text-emerald',
  amber: 'border-amber-border bg-amber-tint text-amber',
  plum: 'border-plum-border bg-plum-tint text-plum',
  crimson: 'border-crimson-border bg-crimson-tint text-crimson',
};

export function getMatchTone(score: number): { tone: TelemetryTone; label: string; className: string } {
  if (score >= 85) return { tone: 'emerald', label: 'Strong Fit', className: TONE_BADGE_CLASSES.emerald };
  if (score >= 70) return { tone: 'cobalt', label: 'Good Fit', className: TONE_BADGE_CLASSES.cobalt };
  if (score >= 55) return { tone: 'amber', label: 'Stretch', className: TONE_BADGE_CLASSES.amber };
  return { tone: 'neutral', label: 'Low Fit', className: TONE_BADGE_CLASSES.neutral };
}

export function getStageTone(stage: string): { tone: TelemetryTone; className: string } {
  const key = stage.trim().toLowerCase();
  if (key === 'offer' || key === 'accepted') return { tone: 'emerald', className: TONE_BADGE_CLASSES.emerald };
  if (key === 'screening' || key === 'interview') return { tone: 'plum', className: TONE_BADGE_CLASSES.plum };
  if (key === 'needs_review' || key === 'action_hold' || key === 'needs_1_click') {
    return { tone: 'amber', className: `${TONE_BADGE_CLASSES.amber} ring-1 ring-amber-ring/40` };
  }
  if (key === 'rejected' || key === 'ghost_high' || key === 'sanctioned') {
    return { tone: 'crimson', className: TONE_BADGE_CLASSES.crimson };
  }
  if (key === 'tailored' || key === 'auto_applied' || key === 'submitted') {
    return { tone: 'cobalt', className: TONE_BADGE_CLASSES.cobalt };
  }
  return { tone: 'neutral', className: TONE_BADGE_CLASSES.neutral };
}

export function getProvenanceTone(kind: 'verified_fact' | 'skill_bridge' | 'blocked_claim'): string {
  if (kind === 'verified_fact') return TONE_BADGE_CLASSES.emerald;
  if (kind === 'skill_bridge') return TONE_BADGE_CLASSES.amber;
  return TONE_BADGE_CLASSES.crimson;
}
```

### 7.2 `packages/ui/src/brand/brand-geometry.ts` Contract (`BU-02`)

```ts
export type BrandDirection = 'flight_delta' | 'parallel_loops' | 'archival_seal';

export interface MarkLayer {
  readonly id: string;
  readonly d: string;
  readonly role: 'cobalt' | 'emerald';
  readonly fillRule?: 'evenodd' | 'nonzero';
}

export const BRAND_MARK_GEOMETRY: Record<BrandDirection, { primary: readonly MarkLayer[]; small: readonly MarkLayer[] }> = {
  flight_delta: {
    primary: [
      { id: 'flight-wing', d: 'M14 52 L86 14 L66 86 L48 86 L60 42 L14 68 Z', role: 'cobalt' },
      { id: 'truth-datum', d: 'M14 76 L38 64 L38 86 L14 86 Z', role: 'emerald' },
    ],
    small: [
      { id: 'flight-wing-sm', d: 'M12 50 L88 12 L68 88 L48 88 L60 42 L12 66 Z', role: 'cobalt' },
      { id: 'truth-datum-sm', d: 'M12 76 L34 66 L34 88 L12 88 Z', role: 'emerald' },
    ],
  },
  parallel_loops: {
    primary: [
      { id: 'loop-north', d: 'M22 46 L52 16 L86 16 L86 32 L58 32 L38 52 L22 52 Z', role: 'cobalt' },
      { id: 'loop-south', d: 'M14 84 L14 68 L42 68 L62 48 L78 48 L78 54 L48 84 Z', role: 'emerald' },
    ],
    small: [
      { id: 'loop-north-sm', d: 'M22 46 L52 16 L86 16 L86 32 L58 32 L38 52 L22 52 Z', role: 'cobalt' },
      { id: 'loop-south-sm', d: 'M14 84 L14 68 L42 68 L62 48 L78 48 L78 54 L48 84 Z', role: 'emerald' },
    ],
  },
  archival_seal: {
    primary: [
      { id: 'sheet-frame', d: 'M18 14 L62 14 L82 34 L82 86 L18 86 Z M32 28 L32 72 L68 72 L68 40 L56 28 Z', role: 'cobalt', fillRule: 'evenodd' },
      { id: 'fact-seal', d: 'M42 44 L58 44 L58 60 L42 60 Z', role: 'emerald' },
    ],
    small: [
      { id: 'sheet-frame-sm', d: 'M18 14 L62 14 L82 34 L82 86 L18 86 Z M32 28 L32 72 L68 72 L68 40 L56 28 Z', role: 'cobalt', fillRule: 'evenodd' },
      { id: 'fact-seal-sm', d: 'M42 44 L58 44 L58 60 L42 60 Z', role: 'emerald' },
    ],
  },
};
```

### 7.3 `apps/web/src/app/icon.svg` Exact Source (`BU-02`)

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <rect width="100" height="100" rx="22" fill="#090C10" />
  <path d="M12 50 L88 12 L68 88 L48 88 L60 42 L12 66 Z" fill="#6097FD" />
  <path d="M12 76 L34 66 L34 88 L12 88 Z" fill="#38C892" />
</svg>
```

### 7.4 Navigation & Accessibility Cross-Ticket Audit Matrix

| Requirement | Enforced In | Verification Command |
| :--- | :--- | :--- |
| Zero duplicate `"Open 3-Pane Studio"` CTA | `BU-04` (`AppSidebar` vs `AppTopbar`) | `navigation-theme.test.tsx` asserts topbar count = `0` |
| `/studio` in slot 1 of Desktop Sidebar & Mobile Nav | `BU-04` (`MAIN_NAV_TABS`) | `navigation-theme.test.tsx` + `390×844` Browser QA |
| `/tools/*` renders full Navbar, Subnav, ThemeToggle & Footer | `BU-04` (`(marketing)/layout.tsx`, `tools/layout.tsx`) | Live Chromium check across all 4 tool routes |
| Zero `bg-cobalt text-surface` contrast inversion | `BU-05`..`BU-08` (`bg-cobalt-btn text-ink-on-cobalt`) | `rg` invariant scan + Dark Mode Browser QA |
| Zero unsigned inline `<script>` CSP violations | `BU-03` (`theme-density-script.ts`) | Clean `next start` Browser QA (`0` console CSP errors) |
| Extension MV3 icons `16/32/48/128` + `0` `.click()` submit | `BU-09` (`wxt.config.ts`, `hud.css`) | `EXT_ICONS_PNG_OK` + `zero-submit.test.ts` |
| RTL `[dir='rtl']` logical Tailwind CSS (`0` physical classes) | `BU-01`..`BU-08` | Automated regex check in `gates/bu-v4/GATES.md` |
