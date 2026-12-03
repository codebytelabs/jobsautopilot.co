# JobsAutopilot (`jobsautopilot.co`) — Silicon Valley UI/UX & Design System Specification

> **Document ID:** `MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM`  
> **Version:** `v2.0` (Build-Ready Design Engineering Contract)  
> **Date:** December 2026  
> **Owner:** Staff Design Systems & Frontend Architecture  
> **Product Identity:** **JobsAutopilot** (`jobsautopilot.co`) — *The Global Truth-First Career OS*  
> **Tagline:** *"Aim sharp. Tailor truthfully. Apply in control."* — *"10 verified applications beat 200 spam blasts."*  
> **Target Stack:** Next.js 15 (App Router, Strict TypeScript) · Tailwind CSS v4 (`@theme`) · `shadcn-ui/ui` · `dip/cmdk` · `TanStack/table` · `clauderic/dnd-kit` · Framer Motion · `wxt-dev/wxt` MV3 Extension (Shadow DOM) · `RenderCV v2.8+ / Typst` PDF Preview

---

## Executive Intent: How Frontend Agents Use This Document

This specification is the **single source of design and interaction truth** for JobsAutopilot across all four client surfaces: Desktop Web, Mobile Responsive Web, Public Free Tools, and the Manifest V3 Chrome Extension Floating HUD. Every color token, contrast ratio, typographic stop, CSS logical property, Shadow DOM `@property` hoisting fix, wireframe geometry, keyboard binding, Framer Motion spring curve, and edge-case recovery flow is locked so frontend and extension engineering agents can build pixel-accurate, accessible, RTL-ready interfaces without design guesswork.

All decisions obey the **Shared Master Contract (`PLAN.md`)**:
- **Zero-Hallucination Provenance:** Every tailored bullet traces visibly to confirmed `truth_nodes` (`F-###`), enforced server-side by PostgreSQL `SECURITY DEFINER` function `assert_document_exportable(doc_id, require_compiled)`.
- **Mandatory Human-in-the-Loop (HITL) Execution:** Zero `.click()` calls on employer Submit buttons, zero cloud-IP auto-apply, zero LinkedIn scraping/Easy Apply bots, and zero Singpass/MyCareersFuture automation.
- **Anti-Dark-Pattern Commerce:** Transparent flat pricing (`Aim $0`, `30-Day Sprint Pass $39` one-time with zero auto-renew, `90-Day Job Hunt Pass $79` one-time with zero auto-renew, `Pro Monthly $29/mo` 1-click cancel, `Career Radar $5/mo` post-hire, `B2B2C Cohort Packs $15–$25/seat` aggregate-only).

---

## 1. Design Philosophy & Anti-AI-Slop Constitution

### 1.1 Aesthetic Thesis: "Archival Ledger × Flight Instrument"

Job search software sits at an emotional fault line: candidates are navigating financial anxiety, opaque automated rejection (90% of U.S. employers report mistakenly rejecting real applicants due to AI-slop spam; 1 in 4 applications are flagged by Greenhouse Real Talent fraud checks), and complex cross-border visa rules. Conventional AI career tools worsen that anxiety with loud purple gradients, slot-machine gamification, and hype copy that undermines trust.

JobsAutopilot establishes an unmistakable editorial-instrument identity synthesized from **Linear's spatial clarity**, **Stripe's documentary craftsmanship**, **Superhuman's triage speed**, and **Ramp's financial-ledger restraint**:

1. **Archival Ledger (Warmth, Verifiability, Dignity):** Every career claim is an audited entry in a personal ledger, never disposable chatbot output. Light mode rests on warm unbleached paper (**Archival Vellum**, `#F9F9F7`) paired with crisp hairline dividers and optical editorial serif headings (`Newsreader`) for milestone prose—evoking permanence, honesty, and calm reading comfort during high-stress job searches.
2. **Flight Instrument (Precision, Telemetry, Control):** Dark mode shifts to low-glare aviation glass (**Cockpit Obsidian**, `#0B0D11`). Scores, Fact IDs (`F-042`), ATS parse percentages (`98.6%`), visa filing counts (`42 FY26 LCAs`), and multi-currency compensation tables render in tabular monospace (`JetBrains Mono`, `tnum zero`). Controls are surgical, deterministic, and immediately keyboard-addressable.

### 1.2 The 92% Monochrome + 4-Signal Chroma Budget

Color is treated as a **scarce telemetry resource**, never wallpaper:

| Viewport Area | Visual Budget | Role |
| :--- | :--- | :--- |
| **92% Neutral Field** | Archival Vellum / Cockpit Obsidian surfaces, hairlines, 3-tier ink hierarchy | Reading comfort, scannable density, zero visual fatigue across 60-minute sessions |
| **Focal Cobalt (~3%)** | Primary CTA, active selection indicator, `:focus-visible` ring, Sensitive Legal/EEO prompt | *"What you act on right now or must answer personally"* |
| **Signal Emerald (~2.5%)** | Confirmed Truth Node (`F-###`), Official Verified Visa Sponsor, Verified Autofill field, `A` Grade | *"Cryptographically or deterministically verified fact"* |
| **Gate Amber (~1.5%)** | Unconfirmed extracted fact, AI-drafted custom answer (`2px` ring), Medium Ghost Risk, Compliance caution | *"Human-in-the-loop review required before proceeding"* |
| **Alert Crimson (~1%)** | High Ghost Risk, Forbidden Country Field, CAPTCHA/Blocker stop, Destructive Delete, `F` Grade | *"Hard stop, legal/compliance risk, or irreversible action"* |

### 1.3 Anti-AI-Slop Constitution (Strictly Banned Patterns)

Frontend PRs and generated UI components **must reject** every pattern listed below:

| Category | Strictly Banned Pattern | JobsAutopilot Replacement |
| :--- | :--- | :--- |
| **Color & Surface** | SaaS purple/indigo-to-pink gradients, neon glow orbs, backdrop-blur glass cards that reduce text contrast | Solid flat surfaces (`#FFFFFF` / `#11141B`), `1px` architectural hairlines, luminance elevation |
| **Gamification** | Confetti bursts on application submit, streak flames, XP bars, bouncing 3D robot mascots | Calm confirmation checkmark + tracker state badge (`Applied · 10:42`) + `Next Queued Job →` |
| **AI Decoration** | Sparkle icons (`✨`) plastered on buttons, "AI Magic" labels, pulsing rainbow borders | Explicit provenance chips (`Grounded in F-014, F-029`), deterministic 5-stage telemetry list, `"Why?"` affordance |
| **Typography** | Heavy `700`/`800`/`900` screaming display fonts, ALL-CAPS multi-sentence banners, unaligned proportional numbers | 4-stop weight ceiling (`400`/`500`/`550`/`600`), sentence case everywhere, `tabular-nums` on every metric |
| **Layout** | Unbounded full-bleed 1200px lines of prose, nested card-inside-card-inside-card boxes | `68ch` max reading measure for JDs, single hairline divisions, flat bento/split-pane geometry |
| **Dark Patterns** | Hidden weekly auto-renewal pricing, countdown panic timers, pre-checked data-sharing consents, greyed-out cancel links | Transparent flat pricing badges (`One-Time · Zero Auto-Renew`), opt-in-off defaults, 1-click Stripe portal cancel |

### 1.4 Voice, Plain-Language Discipline & Banned Copy Guardrail

JobsAutopilot speaks with **calm, factual precision** in active voice:
- **Grade-8 Plain Language Baseline (`Calm` Mode):** Every control names what the user controls, never internal engineering jargon. The term `ATS` is explained inline on first encounter (*"the employer's application system"*). Errors never apologize vaguely; they state exactly what stopped and the single next recovery action.
- **Telemetry Shorthand (`Command` Mode):** Power users see compact structured strings (`Greenhouse · 98.6% parse · F-042`) with full plain-language expansion on hover or `Space`.
- **Banned Copy List (Brand & Legal/ToS Hard Block):** The following phrases are prohibited across landing pages, onboarding, tooltips, emails, and extension UI (enforced via CI copy-lint):
  - *"Guaranteed job"* / *"Guaranteed interviews"* / *"10x your callbacks"*
  - *"Beat the ATS"* / *"Hack the algorithm"* / *"Fool recruiters"*
  - *"Apply to 1,000 jobs"* / *"Auto-apply while you sleep"* / *"1-click mass apply"*
  - *"AI magic"* / *"Supercharge your career"* / *"Company X posts fake jobs"* (Ghost Risk is always framed strictly as a **likelihood signal** shown only to the individual user, never a public accusation).

### 1.5 Regulatory Transparency Built Into Chrome (Verified December 2026)

Compliance is expressed through native, calm UI patterns—never buried in 40-page legalese:
- **EU AI Act Article 50 (Live Aug/Dec 2026):** Every AI-assisted surface (tailored bullets, custom screening answer drafts, interview prep questions, Phase 2 voice mock practice) renders a persistent, non-dismissible provenance affordance (`AI-assisted draft · Grounded in your verified facts · Why?`). Candidate-side assistance remains outside Annex III employer high-risk scope, and all final submissions are human-approved and human-submitted.
- **Singapore PDPC (March 2024 AI Recommendation & July 20, 2026 GenAI Advisory Guidelines):** Onboarding displays a dedicated plain-language AI processing card specifying what models receive (redacted professional facts only), guaranteeing **zero LLM training on candidate resumes**, and keeping *"Use anonymized diagnostics to improve scoring"* **OFF by default** as a separate toggle.
- **India DPDP Act 2023 & Rules 2025 (Phase 2 Consent Managers Live Nov 2026; Phase 3 May 2027) & Saudi PDPL (SDAIA SCCs):** Settings → Privacy provides itemized, revocable per-purpose consent switches, cross-border processing disclosures, 1-click JSON/ZIP full data export, and cryptographic account erasure.

---

## 2. Dual-Persona Adaptive Density System (`Calm` ↔ `Command`)

JobsAutopilot serves two equally important user cohorts from one coherent component library without forcing either group into an alien interface:
- **Persona A (`Calm` Default):** Laid-off non-tech PMETs, regional career switchers, graduates, and mobile-commute users who want breathable spacing, explicit button labels, reassuring plain-language explanations, and zero cognitive overload.
- **Persona B (`Command` Mode):** Mid-to-senior Cross-Border Software, Cloud, Data, and AI Engineers on desktop triaging 20–40 visa-sponsored roles/day who crave Superhuman-speed single-key triage, compact table density, inline `F-###` provenance tags, and optional RenderCV YAML inspection.

### 2.1 Mode Contract & Discovery Transition

- **HTML Attribute:** `<html data-density="calm">` or `<html data-density="command">`, synchronized across SSR cookies (`ja_density`) to guarantee zero layout shift (CLS = `0.00`).
- **Instant Toggle:** `Cmd+.` (macOS) / `Ctrl+.` (Windows/Linux), top-rail mode switch, or `Cmd+K` → `Switch Density Mode`.
- **Smart Default & Progressive Discovery:**
  1. Viewports `< 1024px` (mobile/tablet) always default to `Calm` (touch targets locked at `≥ 48×48px`).
  2. Desktop users start in `Calm` during Onboarding so verification stays stress-free.
  3. **Keyboard-Discovery Promotion:** When a desktop user in `Calm` mode triggers `Cmd+K` or navigates the Aim Queue with `J`/`K` twice in one session, a subtle bottom-inline-end toast appears once: *"Looks like you prefer the keyboard. Switch to Command density for faster triage? `[Switch (Cmd+.)]` `[Stay in Calm]`"*.

### 2.2 Exact `Calm` vs. `Command` Design Matrix

| Dimension | `Calm` Mode (PMET / Mobile Default) | `Command` Mode (Staff Engineer / Desktop Power) |
| :--- | :--- | :--- |
| **Root Body Font Size** | `15px` (`0.9375rem`), line-height `1.60` | `13.5px` (`0.84375rem`), line-height `1.45` |
| **Primary Button Height** | `44px` (`48px` on touch devices) | `32px` (toolbar icon buttons `28px`, min `4px` gap) |
| **Input / Select Height** | `44px` (`padding-inline: 14px`) | `32px` (`padding-inline: 10px`) |
| **Queue List Row Height** | `88px` comfortable card (2-line title + 3 explicit pills) | `52px` hairline row (single-line title + compact badges) |
| **Card Internal Padding** | `20px` (`--space-5`) | `12px` (`--space-3`) |
| **Grid / Stack Gap** | `16px` (`--space-4`) | `8px` (`--space-2`) |
| **Action Chrome** | Persistent labeled buttons (`Approve`, `Skip`, `Inspect`) | Compact icon + `<kbd>` hints (`A`, `S`, `B`, `Space`), hover-elevated |
| **AI & Score Disclosure** | Expanded plain-language *"Why this score?"* 3-bullet summary visible by default | Compact `A · 91` mono pill + inline spark-bars; full breakdown on `Space` or hover |
| **Provenance Display** | Friendly inline *"Source: Confirmed Fact"* drawer link on click | Inline `[F-042]` mono chips beside every bullet + instant hover magnetic highlight |
| **Resume Studio Editor** | Guided Visual Diff + plain-language click-to-edit bullets | Visual Diff + toggleable split **RenderCV YAML** code pane with live schema linting |
| **Keyboard Hints** | Hidden by default (discoverable via `?` help sheet) | Persistent subtle `<kbd>` caps (`J/K`, `A`, `S`, `W`, `Cmd+K`) |

### 2.3 Density CSS Variable Contract

```css
:root,
[data-density="calm"] {
  --density-text-body: 0.9375rem;      /* 15px */
  --density-leading-body: 1.60;
  --density-control-h: 2.75rem;        /* 44px (48px under @media (pointer: coarse)) */
  --density-control-sm-h: 2.25rem;     /* 36px */
  --density-row-h: 5.5rem;             /* 88px */
  --density-card-pad: 1.25rem;         /* 20px */
  --density-gap: 1rem;                 /* 16px */
  --density-kbd-display: none;
}

[data-density="command"] {
  --density-text-body: 0.84375rem;     /* 13.5px */
  --density-leading-body: 1.45;
  --density-control-h: 2rem;           /* 32px */
  --density-control-sm-h: 1.75rem;     /* 28px — strictly > WCAG 2.2 24px minimum */
  --density-row-h: 3.25rem;            /* 52px */
  --density-card-pad: 0.75rem;         /* 12px */
  --density-gap: 0.5rem;               /* 8px */
  --density-kbd-display: inline-flex;
}

@media (pointer: coarse) {
  :root,
  [data-density="calm"],
  [data-density="command"] {
    --density-control-h: 3rem;         /* 48px mandatory touch floor */
    --density-control-sm-h: 3rem;      /* 48px mandatory touch floor */
  }
}
```

---

## 3. Complete Color System & Copy-Paste `tokens.css` (Tailwind v4 `@theme`)

All color primitives are authored in perceptually uniform **OKLCH** with mathematically matched sRGB HEX fallbacks. Every text-on-surface pairing is verified against **WCAG 2.2 AA (`≥ 4.5:1` normal text, `≥ 3.0:1` UI components & focus borders)**.

### 3.1 Light Theme — `Archival Vellum` (`#F9F9F7`)

| Semantic Token | HEX | OKLCH | Role / Pairing | Verified WCAG Contrast |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F9F9F7` | `oklch(0.982 0.003 106.4)` | Primary page canvas (warm unbleached paper) | Base |
| `--bg-surface` | `#FFFFFF` | `oklch(1.000 0.000 89.9)` | Primary cards, reading pane, modals, PDF frame | Base elevated |
| `--bg-subtle` | `#F2F1EC` | `oklch(0.958 0.007 97.4)` | Sidebar rail, table headers, inactive tabs, code wells | Base recessed |
| `--bg-sunken` | `#EAE8E1` | `oklch(0.931 0.010 93.6)` | Input inset track, hover fill on subtle surface | Base sunken |
| `--border-default` | `#E2E0D8` | `oklch(0.906 0.011 95.2)` | Primary `1px` architectural hairlines | Decorative divider |
| `--border-strong` | `#C8C5BA` | `oklch(0.823 0.015 94.2)` | Form input outlines, active tab dividers | Crisp control edge |
| `--ink-primary` | `#12151C` | `oklch(0.196 0.015 266.8)` | Primary headings, body copy, key metrics | **17.33:1** on Canvas (AAA) |
| `--ink-secondary` | `#454C59` | `oklch(0.415 0.024 262.9)` | Supporting descriptions, metadata, JD body | **8.19:1** on Canvas (AAA) |
| `--ink-tertiary` | `#5F6775` | `oklch(0.512 0.024 261.7)` | Timestamps, secondary captions, `<kbd>` labels | **5.41:1** on Canvas / **5.04:1** on Subtle (AA) |
| `--signal-cobalt` | `#1849D6` | `oklch(0.476 0.221 264.3)` | Primary CTA fill (`#FFF` ink), links, focus ring, Sensitive Q | **7.09:1** on Surface / **6.72:1** on Canvas (AA+) |
| `--signal-cobalt-hover` | `#133BB0` | `oklch(0.413 0.190 264.4)` | Primary CTA hover / active pressed fill | **9.21:1** with `#FFFFFF` ink (AAA) |
| `--signal-cobalt-tint` | `#EDF2FF` | `oklch(0.961 0.018 269.1)` | Cobalt chip bg, active queue row wash | **6.33:1** with `--signal-cobalt` ink (AA) |
| `--signal-emerald` | `#0B704E` | `oklch(0.484 0.101 163.1)` | Verified Truth Node, Licensed Visa Sponsor, `A` Grade | **5.79:1** on Canvas / **5.53:1** on Tint (AA) |
| `--signal-emerald-tint` | `#E9F7F1` | `oklch(0.964 0.017 168.5)` | Verified badge fill, diff insertion highlight | **5.53:1** with `--signal-emerald` ink (AA) |
| `--signal-amber` | `#9A4B06` | `oklch(0.503 0.126 52.3)` | HITL Review text, Medium Ghost Risk, Compliance warning | **5.89:1** on Canvas / **5.78:1** on Tint (AA) |
| `--signal-amber-ring` | `#B45309` | `oklch(0.555 0.163 48.9)` | Extension `2px` AI-Drafted field border ring | **5.02:1** on `#FFFFFF` / **4.76:1** on Canvas / **4.44:1** on `--bg-subtle` (≥ 3.0:1 WCAG 1.4.11 AA+ on all light surfaces) |
| `--signal-amber-tint` | `#FEF6E6` | `oklch(0.975 0.023 84.6)` | AI-Draft callout fill, unverified claim banner | **5.78:1** with `--signal-amber` ink (AA) |
| `--signal-crimson` | `#B91C1C` | `oklch(0.505 0.190 27.5)` | High Ghost Risk, Forbidden Field error, CAPTCHA stop, `F` | **6.14:1** on Canvas / **5.66:1** on Tint (AA) |
| `--signal-crimson-tint` | `#FDECEC` | `oklch(0.957 0.018 17.5)` | Error banner fill, diff deletion wash | **5.66:1** with `--signal-crimson` ink (AA) |

### 3.2 Dark Theme — `Cockpit Obsidian` (`#0B0D11`)

| Semantic Token | HEX | OKLCH | Role / Pairing | Verified WCAG Contrast |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0B0D11` | `oklch(0.159 0.009 264.3)` | Primary deep cockpit canvas (zero pure `#000` halation) | Base |
| `--bg-surface` | `#11141B` | `oklch(0.191 0.015 266.8)` | Primary cards, reading pane, sidebar rail | Luminance step +1 |
| `--bg-elevated` | `#171B24` | `oklch(0.222 0.019 266.1)` | Modals, `Cmd+K` palette, popovers, Extension HUD | Luminance step +2 |
| `--bg-sunken` | `#07090C` | `oklch(0.139 0.008 255.5)` | Code wells, YAML editor track, recessed inputs | Luminance step -1 |
| `--border-default` | `#232936` | `oklch(0.281 0.026 265.4)` | Hairline `1px` panel dividers | Clean structural edge |
| `--border-strong` | `#364054` | `oklch(0.371 0.037 264.0)` | Interactive input outlines, hovered card borders | Crisp active edge |
| `--ink-primary` | `#F3F5F8` | `oklch(0.969 0.005 258.3)` | Primary headings, body copy, key metrics | **17.80:1** on Canvas (AAA) |
| `--ink-secondary` | `#A8B1C2` | `oklch(0.759 0.026 263.3)` | Supporting prose, JD text, table cells | **9.01:1** on Canvas (AAA) |
| `--ink-tertiary` | `#828CA0` | `oklch(0.639 0.032 264.3)` | Captions, timestamps, `<kbd>` hints | **5.75:1** on Canvas / **5.09:1** on Elevated (AA) |
| `--signal-cobalt` | `#5B8BFF` | `oklch(0.660 0.180 265.0)` | Links, active focus rings, Sensitive Q outline, icons | **6.09:1** on Canvas / **5.77:1** on Surface (AA) |
| `--signal-cobalt-btn` | `#2B5CE6` | `oklch(0.530 0.216 264.8)` | Solid primary CTA button fill (`#F3F5F8` ink) | **5.09:1** with `--ink-primary` (AA) |
| `--signal-cobalt-hover` | `#224FD1` | `oklch(0.485 0.215 264.8)` | Primary CTA hover / active pressed fill (`#F3F5F8` ink) | **6.14:1** with `--ink-primary` (AA+) |
| `--signal-cobalt-tint` | `#131D38` | `oklch(0.237 0.054 267.0)` | Active queue row wash, Cobalt pill background | **5.22:1** with `--signal-cobalt` ink (AA) |
| `--signal-emerald` | `#34D399` | `oklch(0.773 0.153 163.2)` | Verified Truth Node, Licensed Visa Sponsor, `A` Grade | **10.12:1** on Canvas / **8.31:1** on Tint (AAA) |
| `--signal-emerald-tint` | `#0D261F` | `oklch(0.246 0.034 172.7)` | Verified pill bg, diff insertion highlight | **8.31:1** with `--signal-emerald` ink (AAA) |
| `--signal-amber` | `#FBBF24` | `oklch(0.837 0.164 84.4)` | HITL Review text, Medium Ghost Risk, Caution badge | **11.65:1** on Canvas / **9.67:1** on Tint (AAA) |
| `--signal-amber-ring` | `#F59E0B` | `oklch(0.769 0.165 70.1)` | Extension `2px` AI-Drafted field border ring | **8.58:1** non-text border on Surface (AAA) |
| `--signal-amber-tint` | `#2A1F0D` | `oklch(0.248 0.034 78.4)` | AI-Draft callout fill, unverified claim banner | **9.67:1** with `--signal-amber` ink (AAA) |
| `--signal-crimson` | `#F87171` | `oklch(0.711 0.166 22.2)` | High Ghost Risk, Forbidden Field error, CAPTCHA stop, `F` | **7.03:1** on Canvas / **6.18:1** on Tint (AA+) |
| `--signal-crimson-tint` | `#2E1418` | `oklch(0.231 0.043 11.2)` | Error banner fill, diff deletion wash | **6.18:1** with `--signal-crimson` ink (AA) |

### 3.3 Fit Grade `A`–`F` Semantic Ramp (Non-Color Shape + Hue Encoding)

Color is **never** the sole conveyor of fit grade. Every grade stamp pairs its semantic color with a bold monospace letter (`A`–`F`), numeric score (`0–100`), and distinct geometric status marker:

| Grade | Score Band | Queue Visibility | Light Ink / Fill / Border | Dark Ink / Fill / Border | Geometric Marker |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`A`** | `85–100` | Primary Aim Queue (top) | `#0B704E` / `#E9F7F1` / `#A7E3CA` | `#34D399` / `#0D261F` / `#185743` | Solid circle `●` (Strong Match) |
| **`B`** | `70–84` | Primary Aim Queue | `#1849D6` / `#EDF2FF` / `#BFD2FF` | `#5B8BFF` / `#131D38` / `#284080` | Half-filled circle `◐` (Good Match) |
| **`C`** | `55–69` | Collapsed section in Queue | `#454C59` / `#F2F1EC` / `#D1CEC4` | `#C4CBD8` / `#1A1F2B` / `#364054` | Hollow ring `○` (Stretch / Gaps) |
| **`D`** | `40–54` | Skipped Drawer (`W` key) | `#9A4B06` / `#FEF6E6` / `#F5D08A` | `#FBBF24` / `#2A1F0D` / `#664810` | Hollow triangle `△` (Weak Fit) |
| **`F`** | `< 40` | Skipped Drawer (`W` key) | `#B91C1C` / `#FDECEC` / `#F5B7B7` | `#F87171` / `#2E1418` / `#6E242B` | Diagonal slash `⊘` (Filtered Out) |

### 3.4 Complete Copy-Paste `tokens.css` (Tailwind CSS v4 `@theme`)

Drop directly into `packages/ui/src/styles/tokens.css` (canonical shared token source imported by `apps/web` and `apps/extension`):

```css
/* ==========================================================================
   JobsAutopilot (jobsautopilot.co) — Design System Tokens (Tailwind CSS v4)
   Theme: Archival Ledger (Light) x Flight Instrument (Dark)
   Standard: WCAG 2.2 AA Verified | 100% Logical Properties Ready
   ========================================================================== */

@import "tailwindcss";

/* 1. Tailwind v4 Static Theme Mapping */
@theme {
  /* Fonts (loaded via next/font in app/layout.tsx) */
  --font-sans: var(--font-geist), "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-serif: var(--font-newsreader), "Newsreader", Georgia, "Times New Roman", serif;
  --font-mono: var(--font-jetbrains-mono), "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  --font-arabic: var(--font-ibm-plex-arabic), "IBM Plex Sans Arabic", "Tahoma", sans-serif;

  /* Semantic Color Aliases -> CSS Variables (auto-switches Light/Dark) */
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-surface-subtle: var(--bg-subtle);
  --color-surface-elevated: var(--bg-elevated);
  --color-surface-sunken: var(--bg-sunken);

  --color-border: var(--border-default);
  --color-border-strong: var(--border-strong);

  --color-ink: var(--ink-primary);
  --color-ink-secondary: var(--ink-secondary);
  --color-ink-tertiary: var(--ink-tertiary);
  --color-ink-inverse: var(--ink-inverse);

  --color-cobalt: var(--signal-cobalt);
  --color-cobalt-btn: var(--signal-cobalt-btn);
  --color-cobalt-hover: var(--signal-cobalt-hover);
  --color-cobalt-tint: var(--signal-cobalt-tint);
  --color-cobalt-border: var(--signal-cobalt-border);

  --color-emerald: var(--signal-emerald);
  --color-emerald-tint: var(--signal-emerald-tint);
  --color-emerald-border: var(--signal-emerald-border);

  --color-amber: var(--signal-amber);
  --color-amber-ring: var(--signal-amber-ring);
  --color-amber-tint: var(--signal-amber-tint);
  --color-amber-border: var(--signal-amber-border);

  --color-crimson: var(--signal-crimson);
  --color-crimson-tint: var(--signal-crimson-tint);
  --color-crimson-border: var(--signal-crimson-border);

  /* Architectural Radii Scale */
  --radius-2xs: 2px;
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-full: 9999px;

  /* Elevation Shadows */
  --shadow-hairline: var(--elev-1);
  --shadow-popover: var(--elev-2);
  --shadow-modal: var(--elev-3);
  --shadow-hud: var(--elev-4);

  /* Motion Timing Functions */
  --ease-instrument: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
}

/* 2. Light Theme — Archival Vellum (Default) */
:root,
[data-theme="light"] {
  color-scheme: light;

  /* Surfaces (HEX fallback followed by OKLCH authoritative value) */
  --bg-canvas: #F9F9F7;
  --bg-canvas: oklch(0.982 0.003 106.4);
  --bg-surface: #FFFFFF;
  --bg-surface: oklch(1.000 0.000 89.9);
  --bg-subtle: #F2F1EC;
  --bg-subtle: oklch(0.958 0.007 97.4);
  --bg-elevated: #FFFFFF;
  --bg-elevated: oklch(1.000 0.000 89.9);
  --bg-sunken: #EAE8E1;
  --bg-sunken: oklch(0.931 0.010 93.6);

  /* Hairlines */
  --border-default: #E2E0D8;
  --border-default: oklch(0.906 0.011 95.2);
  --border-strong: #C8C5BA;
  --border-strong: oklch(0.823 0.015 94.2);

  /* Ink Hierarchy */
  --ink-primary: #12151C;
  --ink-primary: oklch(0.196 0.015 266.8);
  --ink-secondary: #454C59;
  --ink-secondary: oklch(0.415 0.024 262.9);
  --ink-tertiary: #5F6775;
  --ink-tertiary: oklch(0.512 0.024 261.7);
  --ink-inverse: #F9F9F7;
  --ink-inverse: oklch(0.982 0.003 106.4);

  /* Semantic Signals */
  --signal-cobalt: #1849D6;
  --signal-cobalt: oklch(0.476 0.221 264.3);
  --signal-cobalt-btn: #1849D6;
  --signal-cobalt-btn: oklch(0.476 0.221 264.3);
  --signal-cobalt-hover: #133BB0;
  --signal-cobalt-hover: oklch(0.413 0.190 264.4);
  --signal-cobalt-tint: #EDF2FF;
  --signal-cobalt-tint: oklch(0.961 0.018 269.1);
  --signal-cobalt-border: #BFD2FF;
  --signal-cobalt-border: oklch(0.864 0.068 266.5);

  --signal-emerald: #0B704E;
  --signal-emerald: oklch(0.484 0.101 163.1);
  --signal-emerald-tint: #E9F7F1;
  --signal-emerald-tint: oklch(0.964 0.017 168.5);
  --signal-emerald-border: #A7E3CA;
  --signal-emerald-border: oklch(0.869 0.065 166.2);

  --signal-amber: #9A4B06;
  --signal-amber: oklch(0.503 0.126 52.3);
  --signal-amber-ring: #B45309;
  --signal-amber-ring: oklch(0.555 0.163 48.9);
  --signal-amber-tint: #FEF6E6;
  --signal-amber-tint: oklch(0.975 0.023 84.6);
  --signal-amber-border: #F5D08A;
  --signal-amber-border: oklch(0.875 0.095 82.0);

  --signal-crimson: #B91C1C;
  --signal-crimson: oklch(0.505 0.190 27.5);
  --signal-crimson-tint: #FDECEC;
  --signal-crimson-tint: oklch(0.957 0.018 17.5);
  --signal-crimson-border: #F5B7B7;
  --signal-crimson-border: oklch(0.835 0.068 19.5);

  /* Focus Ring */
  --focus-ring: var(--signal-cobalt);
  --focus-offset: var(--bg-canvas);

  /* Hairline-First Elevation (Light) */
  --elev-1: 0 1px 2px oklch(0.196 0.015 266.8 / 0.04);
  --elev-2: 0 4px 12px -2px oklch(0.196 0.015 266.8 / 0.08), 0 1px 3px oklch(0.196 0.015 266.8 / 0.05);
  --elev-3: 0 16px 36px -8px oklch(0.196 0.015 266.8 / 0.14), 0 4px 12px -2px oklch(0.196 0.015 266.8 / 0.06);
  --elev-4: 0 20px 44px -10px oklch(0.196 0.015 266.8 / 0.18), 0 0 0 1px var(--border-default);
}

/* 3. Dark Theme — Cockpit Obsidian */
[data-theme="dark"],
.dark {
  color-scheme: dark;

  --bg-canvas: #0B0D11;
  --bg-canvas: oklch(0.159 0.009 264.3);
  --bg-surface: #11141B;
  --bg-surface: oklch(0.191 0.015 266.8);
  --bg-subtle: #11141B;
  --bg-subtle: oklch(0.191 0.015 266.8);
  --bg-elevated: #171B24;
  --bg-elevated: oklch(0.222 0.019 266.1);
  --bg-sunken: #07090C;
  --bg-sunken: oklch(0.139 0.008 255.5);

  --border-default: #232936;
  --border-default: oklch(0.281 0.026 265.4);
  --border-strong: #364054;
  --border-strong: oklch(0.371 0.037 264.0);

  --ink-primary: #F3F5F8;
  --ink-primary: oklch(0.969 0.005 258.3);
  --ink-secondary: #A8B1C2;
  --ink-secondary: oklch(0.759 0.026 263.3);
  --ink-tertiary: #828CA0;
  --ink-tertiary: oklch(0.639 0.032 264.3);
  --ink-inverse: #0B0D11;
  --ink-inverse: oklch(0.159 0.009 264.3);

  --signal-cobalt: #5B8BFF;
  --signal-cobalt: oklch(0.660 0.180 265.0);
  --signal-cobalt-btn: #2B5CE6;
  --signal-cobalt-btn: oklch(0.530 0.216 264.8);
  --signal-cobalt-hover: #224FD1;
  --signal-cobalt-hover: oklch(0.485 0.215 264.8);
  --signal-cobalt-tint: #131D38;
  --signal-cobalt-tint: oklch(0.237 0.054 267.0);
  --signal-cobalt-border: #284080;
  --signal-cobalt-border: oklch(0.378 0.110 265.4);

  --signal-emerald: #34D399;
  --signal-emerald: oklch(0.773 0.153 163.2);
  --signal-emerald-tint: #0D261F;
  --signal-emerald-tint: oklch(0.246 0.034 172.7);
  --signal-emerald-border: #185743;
  --signal-emerald-border: oklch(0.415 0.078 166.5);

  --signal-amber: #FBBF24;
  --signal-amber: oklch(0.837 0.164 84.4);
  --signal-amber-ring: #F59E0B;
  --signal-amber-ring: oklch(0.769 0.165 70.1);
  --signal-amber-tint: #2A1F0D;
  --signal-amber-tint: oklch(0.248 0.034 78.4);
  --signal-amber-border: #664810;
  --signal-amber-border: oklch(0.440 0.095 74.0);

  --signal-crimson: #F87171;
  --signal-crimson: oklch(0.711 0.166 22.2);
  --signal-crimson-tint: #2E1418;
  --signal-crimson-tint: oklch(0.231 0.043 11.2);
  --signal-crimson-border: #6E242B;
  --signal-crimson-border: oklch(0.390 0.105 18.0);

  --focus-ring: var(--signal-cobalt);
  --focus-offset: var(--bg-canvas);

  /* Luminance-Stepped Hairline Elevation (Dark — zero muddy black blobs) */
  --elev-1: inset 0 1px 0 oklch(1 0 0 / 0.04);
  --elev-2: inset 0 1px 0 oklch(1 0 0 / 0.06), 0 8px 20px oklch(0 0 0 / 0.35);
  --elev-3: inset 0 1px 0 oklch(1 0 0 / 0.08), 0 20px 48px oklch(0 0 0 / 0.55);
  --elev-4: inset 0 1px 0 oklch(1 0 0 / 0.09), 0 0 0 1px var(--border-strong), 0 24px 56px oklch(0 0 0 / 0.65);
}

/* 4. Base Layer: Focus, Scroll Margin, Tabular Numerals & Arabic RTL */
@layer base {
  html {
    background-color: var(--bg-canvas);
    color: var(--ink-primary);
    font-family: var(--font-sans);
    font-size: 16px;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  /* Day-1 Arabic RTL Typography Protection */
  :lang(ar),
  [dir="rtl"] {
    font-family: var(--font-arabic);
    letter-spacing: 0px !important;
    line-height: 1.72;
  }

  /* WCAG 2.2 AA Focus Not Obscured (2.4.11) + High-Contrast Dual Ring */
  :where(a, button, input, select, textarea, [tabindex]):focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
    scroll-margin-block: 88px;
  }

  /* Telemetry Monospace Numeric Alignment */
  .font-telemetry {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums slashed-zero;
    font-feature-settings: "tnum" 1, "zero" 1;
  }
}
```

---

## 4. Typography, Spatial Grid, Radii & Elevation System

### 4.1 Four-Family Type System & Restraint Rules

1. **`Geist` (`--font-sans`) — Operational Workhorse:** Used across 88% of interface copy: navigation, forms, buttons, filter pills, tooltips, Kanban cards, and extension HUD labels. Crisp vertical rhythm and high x-height maintain clarity at `13.5px` in `Command` mode.
2. **`Newsreader` (`--font-serif`, Variable Optical Size `opsz 6..72`) — Editorial Authority:** Strictly rationed to 5 high-meaning slots: (a) Onboarding step questions, (b) Job Title header in the Job Detail / Aim Queue inspector, (c) Resume Document Studio header preview, (d) Empty-state headlines, and (e) Offer Milestone summary titles. **Never** used on buttons, table columns, badges, or dense forms.
3. **`JetBrains Mono` (`--font-mono`, `tnum` + `zero`) — Instrument Telemetry:** Used on every numeric readout and verifiable identifier: Fit Scores (`91/100`), Fact IDs (`F-042`), ATS Parse Scores (`98.6%`), Visa Filing counts (`517,856`), Compensation & FX figures (`S$14,500/mo`), Dates (`04/2026`), `<kbd>` shortcut caps, and optional RenderCV YAML mode.
4. **`IBM Plex Sans Arabic` (`--font-arabic`) — First-Class RTL Companion:** Loaded dynamically for `ar` locale and Gulf bilingual previews. Enforces `letter-spacing: 0px !important` (preserving Arabic cursive connections) and `line-height: 1.72` (accommodating *tashkeel*/diacritics cleanly).

### 4.2 Strict 4-Stop Weight Discipline & Type Scale

Weights `700`, `800`, and `900` are **banned** from UI chrome. Hierarchy is driven by size, optical font contrast, ink tier (`primary` vs `secondary` vs `tertiary`), and hairline whitespace:

| Role Token | Family | Size (`Calm` / `Command`) | Line Height | Weight | Tracking | Example Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `type-editorial-xl` | `Newsreader` (`opsz 36`) | `30px` / `26px` | `1.18` | `500` | `-0.02em` | Onboarding prompts, Offer summary hero |
| `type-editorial-lg` | `Newsreader` (`opsz 24`) | `22px` / `20px` | `1.25` | `500` | `-0.015em` | Job Title in Inspector, Empty State title |
| `type-heading-md` | `Geist` | `17px` / `15px` | `1.35` | `600` | `-0.015em` | Page headers, Drawer titles, Modal headers |
| `type-heading-sm` | `Geist` | `14px` / `13px` | `1.40` | `600` | `-0.01em` | Section headers, Card titles, Role headers |
| `type-label` | `Geist` | `13px` / `12px` | `1.35` | `550` | `0em` | Form labels, Table column headers, Nav items |
| `type-body` | `Geist` | `15px` / `13.5px` | `1.60` / `1.45` | `400` | `0em` | JD prose (`max-width: 68ch`), Truth Ledger text |
| `type-caption` | `Geist` | `12.5px` / `11.5px` | `1.45` | `400` | `0.005em` | Helper copy, timestamps, compliance footnotes |
| `type-telemetry-lg` | `JetBrains Mono` | `20px` / `18px` | `1.15` | `600` | `-0.02em` | Fit Grade `A · 91`, Comp totals, Pass counter |
| `type-telemetry-sm` | `JetBrains Mono` | `12px` / `11px` | `1.30` | `500` | `0em` | `F-042` chips, `98.6%` ATS score, `<kbd>` caps |

### 4.3 `4px` Micro-Grid, Layout Measure & Breakpoints

- **Spatial Unit:** Strict `4px` base grid (`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`). Half-steps (`2px`, `6px`) allowed exclusively inside compact badges and `<kbd>` keycaps.
- **Shell & Reading Measures:**
  - Desktop App Shell max-width: `100%` fluid up to `1680px` (centered beyond `1680px` with hairline outer rails).
  - Editorial / Onboarding / Settings single-column max-width: `720px`.
  - Job Description & Cover Note reading prose measure: `max-inline-size: 68ch`.
- **Responsive Breakpoints:**
  - `mobile` (`< 768px`): Single-column, 4-tab bottom bar (`56px + env(safe-area-inset-bottom)`), `Calm` density locked, `48×48px` touch targets.
  - `tablet` (`768px–1023px`): Collapsible icon rail (`56px`), slide-over inspector drawer.
  - `desktop` (`1024px–1439px`): Collapsible full rail (`236px` ↔ `56px`), split-pane Aim Queue (`38%` / `62%`), dual-pane Studio (`50%` / `50%`).
  - `wide` (`≥ 1440px`): Expanded 3-column Provenance Studio (JD Pills `22%` · Tailored Diff `42%` · Live Typst PDF `36%`).

### 4.4 Radii & Hairline-First Elevation Ladder

| Elevation Level | Surface Token (Light / Dark) | Border Treatment | Shadow Token | Assigned Components |
| :--- | :--- | :--- | :--- | :--- |
| **Level 0 (Canvas)** | `#F9F9F7` / `#0B0D11` | None | None | App viewport backdrop, Kanban board background |
| **Level 1 (Ledger Card)** | `#FFFFFF` / `#11141B` | `1px solid var(--border-default)` | `--elev-1` | Queue rows, Truth Ledger cards, Tracker columns, KPI tiles |
| **Level 2 (Interactive Popover)** | `#FFFFFF` / `#171B24` | `1px solid var(--border-strong)` | `--elev-2` | Country Switcher dropdown, Provenance hover card, Tooltips |
| **Level 3 (Sheet / Modal / `Cmd+K`)** | `#FFFFFF` / `#171B24` | `1px solid var(--border-strong)` | `--elev-3` | `Cmd+K` Command Palette, "Why We Skipped" drawer, Modals |
| **Level 4 (Floating Extension HUD)** | `#FFFFFF` / `#171B24` | `1px solid var(--border-strong)` | `--elev-4` | Shadow DOM Floating HUD overlaid on third-party ATS pages |

---

## 5. Navigation, Information Architecture & 4 Coordinated Chrome Surfaces

### 5.1 Unified 6-Loop Information Architecture

Every screen maps cleanly onto one of the 6 core product loops so users never lose spatial orientation:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  FREE TOOLS (/tools/*) ──▶ [1] ONBOARD (/onboarding · /ledger/verify)        │
│                                    │                                         │
│                                    ▼                                         │
│                            [2] TRUTH LEDGER (/ledger · /ledger/verify)       │
│                                    │  ◄─── New Claim Guard                   │
│                                    ▼                                         │
│                            [3] AIM QUEUE (/queue · /today · /jobs/[id])      │
│                                    │  (Approve 'A' or Mobile /relay)         │
│                                    ▼                                         │
│                            [4] RESUME STUDIO (/studio/[docId])               │
│                                    │  (8 Country Packs · Diff · Typst PDF)   │
│                                    ▼                                         │
│                            [5] APPLY RELAY (/relay · /relay/[token]) + HUD   │
│                                    │  (T0 Copy Kit / T1-T2 HITL / T3 Email)  │
│                                    ▼                                         │
│                            [6] TRACKER & CAREER (/tracker · /career/*)       │
│                                (Kanban · Dossier · Offers · Radar · Roadmap) │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Surface 1 — Desktop Collapsible Rail (`236px` ↔ `56px`)

- **Toggle Shortcut:** `[` key or collapse icon at rail header. Transitions smoothly in `180ms` (`--ease-instrument`).
- **Structure (Strict 6-Item Primary Cap — Zero Navigation Bloat):**
  1. **Brand Header (`48px`):** JobsAutopilot compass-crosshair geometric mark + active Country Pack badge (`SG` / `DE` / `US` click to switch) + `Cmd+K` search trigger (`⌘K`).
  2. **Primary Navigation:**
     - `Today` (`/today`) — Daily briefing, A/B count, Relay ready banner.
     - `Aim Queue` (`/queue`) — Live badge with unread A/B count (`14`); job detail opens at `/jobs/[jobId]`.
     - `Truth Ledger` (`/ledger` · `/onboarding`) — Amber count badge ONLY if unconfirmed extracted facts exist (`3 to verify`).
     - `Resume Studio` (`/studio/[docId]`) — Tailored documents, provenance diff & Country Compliance packs.
     - `Tracker` (`/tracker`) — Kanban/Table pipeline + Interview Prep Dossiers (`/tracker/[appId]/prep`).
     - `Career & Offers` (`/offers`) — Multi-currency Offer Calculator, Skill-Gap Roadmap (`/career/skill-roadmap`), Insider Referrals (`/referrals`), LinkedIn Audit (`/career/linkedin-audit`), and Post-Hire Career Radar.
  3. **Bottom Utility Cluster (Pinned with `1px` top hairline):**
     - **Extension Status Indicator:** Emerald dot (`Extension Ready · v1.0`) or Cobalt link (`Install / Pair Extension`).
     - **Desktop Relay Pill:** Shows queued mobile approvals (`5 ready to apply →`, routes to `/relay`).
     - **Pass Meter (Zero-Surprise Transparency):** Compact inline progress bar showing active plan (`Sprint Pass · 96/120 left · 21d`) or Free quota (`Aim Free · 2/3 CVs left`).
     - **Density Toggle (`Calm` / `Command`)** + **Theme Toggle** + **Settings & Billing** (`/settings` · `/billing`, plus role-gated `/org/[slug]` and `/admin`).

### 5.3 Surface 2 — Global Command Palette (`Cmd+K` via `dip/cmdk`, MIT)

The `Cmd+K` palette (`max-inline-size: 620px`, anchored `14vh` from block-start, Level 3 elevation) is the fastest control plane in JobsAutopilot:

| Input Pattern | Instant Behavior |
| :--- | :--- |
| **Paste any Job URL or raw JD text** (incl. copied LinkedIn text) | Immediately detects URL/text, invokes `POST /api/v1/jobs/import`, and renders an inline 3-second card with **Fit Grade (`A`–`F`)**, **Ghost Shield**, **Visa Sponsor Shield**, and `[Tailor Now ↵]`. Zero crawling of LinkedIn; processes only user-pasted content. |
| **`F-042` or `@fact <keyword>`** | Fuzzy-searches confirmed & unconfirmed `truth_nodes`; pressing `Enter` jumps directly to `/ledger?focus=F-042` with magnetic highlight pulse. |
| **`country:DE` or `switch country`** | Instant switcher across all 8 compliance packs (`us`, `uk`, `de_dach`, `nl_eu`, `sg_apac`, `au`, `in`, `gulf_mena`). |
| **`skipped` / `why skipped`** | Opens the *"Why We Skipped N Jobs Today"* drawer directly. |
| **`apply` / `relay` / `apply session`** | Launches Desktop Apply Session (`/relay`) for queued mobile approvals or displays the Scan-to-Resume QR modal. |
| **`copy track email`** | Copies `<uid_token>@track.jobsautopilot.co` to clipboard with confirmation toast. |
| **`calm` / `command` / `dark` / `light` / `rtl`** | Zero-reload preference switches (`Cmd+.` for density). |

### 5.4 Surface 3 — Mobile 4-Tab Bottom Bar (`56px + safe-area`)

- **Fixed Geometry:** `block-size: calc(56px + env(safe-area-inset-bottom))`, `padding-block-end: env(safe-area-inset-bottom)`, `border-block-start: 1px solid var(--border-default)`, `background: var(--bg-surface)`.
- **4 Primary Tabs (Each target `≥ 48×48px`):**
  1. `Queue` — Commute swipe/button triage deck (`/relay` mobile view / `/queue`).
  2. `Apply` — Approved jobs ready for Desktop Apply Session + T3 Email & T0 Copy Kits (`/relay`).
  3. `Ledger` — Confirmed facts & rapid verification cards (`/ledger` · `/onboarding`).
  4. `Tracker` — Compact mobile status list + Interview Prep Dossiers (`/tracker` · `/tracker/[appId]/prep`).
- **Top Sticky Mobile Header (`52px`):** Screen title + Paste-JD icon button (`48×48px`) + More sheet trigger (Resume Studio `/studio/[docId]`, Offer Calculator `/offers`, Referrals `/referrals`, Free Tools `/tools/*`, Settings `/settings`, Billing `/billing`).

### 5.5 Surface 4 — Chrome Extension Shadow DOM Floating HUD (`wxt-dev/wxt` MV3)

- **Positioning:** Fixed at `inset-block-start: 16px`, `inset-inline-end: 16px`, `z-index: 2147483640`.
- **Dimensions:** `inline-size: 344px` expanded (`max-block-size: calc(100dvh - 32px)`, internal scroll), collapsible to a `48×48px` circular-square (`8px` radius) status dock pill showing live checklist ratio (`3/4`) so it never obstructs host ATS controls.
- **Drag Handle:** Vertical reposition handle along top bar (`cursor: grab`) + keyboard `Alt+Shift+J` toggle visibility so users can park the HUD away from Workday or Greenhouse sidebars.

---

## 6. Signature UX Innovations & Full Career Lifecycle Specifications

JobsAutopilot differentiates visually and experientially through **six proprietary interaction systems** plus six tightly integrated post-apply lifecycle modules. Each specification below defines exact anatomy, micro-interactions, keyboard bindings, and invariant enforcement.

### 6.1 Innovation 1 — Master Truth Ledger & Magnetic Provenance Inspector

The **Master Truth Ledger** (`truth_nodes`, `truth_evidence`) is the visual and cryptographic heart of the product. Users never wonder *"Did the AI make that up?"* because every claim is magnetically tethered to an atomic, user-confirmed fact.

#### A. `<4 Minute` Onboarding Verification Deck (`/onboarding` · `/ledger/verify`)
1. **Upload / Parse Step:** Drag-and-drop PDF/DOCX/TXT (max 10 MB) or LinkedIn PDF export (zero scraping). Fast parser (`pdfplumber`/`mammoth.js`) finishes in `<2s`; complex 2-column or scanned PDFs visibly escalate to `docling` with plain-language status (*"Reading complex 2-column layout carefully — about 8 seconds"*).
2. **Role-Grouped Verification Deck:** Extracted facts appear as clean stacked Ledger Cards grouped by employer/education. Each card shows **Fact Type** (`employment`, `achievement`, `skill`, `education`, `certification`, `language`, `work_authorization`, `preference`), extracted text, highlighted numeric metrics, and source page reference.
3. **Rapid Confirmation Controls:**
   - **Mobile & `Calm`:** Three `48×48px` buttons below card (`Reject` · `Edit` · `Confirm Fact ✓`) + optional right/left swipe.
   - **Desktop `Command`:** `Y` Confirm (`status = 'confirmed'`), `E` Inline Edit (`status = 'edited'`; verified nodes satisfy `status IN ('confirmed', 'edited')`), `N` Reject, `Shift+Y` Confirm entire clean role block.
   - Live progress bar (`18 of 24 facts confirmed · ~1m 20s left`) keeps total onboarding verification under 4 minutes.
4. **The Eight Open Questions (Skippable, Resumable):** Presented one editorial `Newsreader` prompt per screen with a persistent `"Skip for now →"` link (never blocks progress). Every answer parses directly into confirmed `truth_nodes` (salary floor, notice period, per-country work authorization, unwritten achievements, hard dealbreakers).
5. **Itemized Privacy Consent Gate (PDPC July 2026 / GDPR / India DPDP / Saudi PDPL):** Plain-language consent card before scoring begins:
   - `[Required]` Process my confirmed facts to score jobs and draft tailored resumes (**zero LLM training on my data**).
   - `[Optional · OFF by default]` Share anonymized scoring diagnostics to improve match quality.

#### B. 3-Way Magnetic Provenance Linking (In Resume Studio)
On wide viewports (`≥ 1440px`, or 2-pane toggle on `1024px–1439px`), hovering or keyboard-focusing any tailored resume bullet activates synchronized magnetic highlighting across three panes:
- **Left Anchor (`JD Requirement Pill`):** Highlights the matched JD requirement (`"Distributed Kafka pipelines · Must-Have"`) with a `1.5px solid var(--signal-cobalt)` ring.
- **Center Target (`Tailored Bullet`):** Subtle `var(--signal-cobalt-tint)` row wash + inline monospace provenance chip(s) `[F-042]` `[F-019]`.
- **Right/Drawer Source (`Confirmed Truth Node`):** Scrolls smoothly (`scroll-margin-block: 88px`) to `F-042` (`"Architected Kafka event bus cutting p99 order latency 40% (140ms→84ms) · Confirmed 2026-11-28"`) highlighted with `1.5px solid var(--signal-emerald)` and subtle hairline connector cue.

#### C. Inline "New Claim Guardrail" on Manual Edit
When a user edits any bullet inline in Resume Studio and adds an entity, tool, employer, date, or metric absent from their confirmed Truth Ledger:
1. Debounced (`150ms`) deterministic verifier compares tokens against `truth_nodes` where `status IN ('confirmed', 'edited')`.
2. Immediately below the edited bullet, an inline **Gate Amber** card slides open (`180ms` `--ease-instrument`):
   - Icon: `⚠` · Copy: **`New claim detected:`** *`'Kubernetes 1.31'` isn't in your verified Truth Ledger yet. Export stays locked until you confirm it's accurate or revert.*
   - Actions: **`[Confirm & Save as Fact F-089]`** (Cobalt primary, atomically inserts `truth_node` with `status = 'confirmed'`, updates `truth_node_ids[]`, unlocks export) · **`[Revert Edit]`** (Ghost button).
3. **Database Hard Invariant Surface:** While any unresolved unverified claim exists, the Export PDF/DOCX buttons display a lock icon and `aria-disabled="true"` tooltip (*"Confirm 1 new claim to unlock export — enforced by Truth Ledger verification"*), mirroring PostgreSQL `assert_document_exportable(doc_id, require_compiled)` raising `422 EXPORT_BLOCKED_UNVERIFIED_CLAIM`.

---

### 6.2 Innovation 2 — Aim Queue Split-Pane Triage

The **Aim Queue** (`/queue`) turns noisy multi-board searching into a 10-minute morning ritual modeled on Superhuman's split-pane velocity.

#### A. Layout Architecture
- **Left Queue Rail (`38%` width, min `360px`, max `460px`):** Virtualized list (`@tanstack/react-virtual`) grouped into `Recommended (A & B Grades)` expanded at top, `Stretch Matches (C Grade)` collapsed accordion below, and a persistent footer pill: **`Skipped 47 jobs today · Review (W)`**.
- **Right Dossier Pane (`62%` width):** Sticky header with **Above-the-Fold 3-Signal Strip** + tabbed body (`Fit Breakdown` · `Full JD` · `Company & Visa` · `Insider Referrals`) + pinned bottom Action Bar.

#### B. Above-the-Fold 3-Signal Strip (Mandatory Before Scrolling)
Every selected job immediately displays three crisp horizontal instrument cards:
1. **Fit Grade Stamp (`A`–`F` + `0–100`):** Letter + score (`A · 91`) + top 3 plain-language match reasons + **Single Biggest Lever** callout (e.g., *"Add proof of Terraform multi-region ops to lift from B (82) to A (88)"*, clickable to answer a 1-field Gap Question straight into the Truth Ledger!).
2. **Ghost-Job Risk Shield (`Low` / `Medium` / `High`):** Framed strictly as a **likelihood estimate**, never an employer accusation. Displays signal tooltip/popover: *First seen 4 days ago · Direct Greenhouse API verified · 0 reposts · Salary disclosed · Employer reply rate: High (anonymized telemetry).*
3. **Official Visa Sponsor Shield:** Displays deterministic registry evidence with source date:
   - `UK`: `Emerald ✓` **UK Home Office Licensed Sponsor** (`Worker · Verified 2026-12-03`)
   - `US`: `Emerald ✓` **USCIS + DOL OFLC Verified** (`42 Certified FY26 LCAs · Median $185k`)
   - `NL`: `Emerald ✓` **IND Recognised Sponsor** (`KvK #34192811 · HSM Eligible`)
   - `CA`: `Emerald ✓` **ESDC Positive LMIA History** (`14 Positions · NOC 21231`)
   - `IE`: `Emerald ✓` **DETE Permit Issuer** (`28 Permits YTD`)
   - `AU`: `Emerald ✓` Home Affairs FOI SBS List **OR** `Crimson ⊘` **ABF Sanctioned Sponsor Alert** (negative risk shield!)
   - `SG`: `Neutral Info` **SG COMPASS / FCF Guidance Only** (*"Singapore has no public EP sponsor register; check COMPASS eligibility notes."*).

#### C. Superhuman Keyboard Choreography (Disableable per WCAG 2.1.4)

| Key | Action | Immediate Visual & Undo Feedback |
| :--- | :--- | :--- |
| `J` / `↓` | Next job in Aim Queue | Moves `2px` Cobalt active inline-start rail; smoothly updates Dossier pane |
| `K` / `↑` | Previous job in Aim Queue | Moves active rail upward |
| `A` | **Approve & Tailor** | Triggers **Live Tailoring Theater** + adds job to Relay / Apply Session; advances to next row |
| `S` | **Skip** | Moves job to Skipped list; shows 5-second toast with optional 1-click reason (`Low pay`, `Wrong stack`, `Location`) + **`[Undo (Z)]`** |
| `B` | **Block Company** | Excludes employer across future discovery; shows confirmation toast with **`[Undo (Z)]`** |
| `Space` | Toggle Quick Fit Rubric / Tailored Preview | Expands/collapses 10-dimension bar chart and gap levers inline |
| `W` | Open **"Why We Skipped N Jobs Today"** Drawer | Slides out `440px` inline-end sheet |
| `P` | Paste External Job URL or JD Text | Opens `Cmd+K` directly in Instant-Score paste mode |

#### D. "Why We Skipped 47 Jobs Today" Drawer (`W` Key)
Builds massive candidate confidence that JobsAutopilot is actively protecting their time:
- Grouped collapsible buckets with exact counts:
  - `Salary below your S$12,000 floor (19)`
  - `High ghost-job risk signals (12)`
  - `Explicit "no visa sponsorship" clause (9)`
  - `Blocked company / industry (4)`
  - `Low skill fit — Grade D/F (3)`
- Each item shows exact filter trigger(s) and a **1-click `[Rescue to Queue]`** button that overrides the hard filter for that role, inserts it into the Aim Queue with an Amber `"Manual Override"` tag, and logs user calibration data.

---

### 6.3 Innovation 3 — Live Tailoring Theater (5-Stage SSE Streaming Telemetry)

Tailoring takes `p50 ~12s` (`p95 < 25s`) because of independent verification and sandboxed Typst PDF compilation. Instead of hiding that craftsmanship behind an opaque spinner, **Live Tailoring Theater** turns waiting time into an auditable 5-stage instrument sequence (`POST /api/v1/jobs/[jobId]/tailor` returning `{ run_id }`, streamed over Server-Sent Events `GET /api/v1/tailor/[runId]/stream` with canonical stages `stage_1_jd_dissect`, `stage_2_truth_select`, `stage_3_fact_audit`, `stage_4_typst_compile`, `stage_5_ats_qa`, `complete`).

| Stage | Target Time | Live Telemetry Display (`aria-live="polite"`) |
| :--- | :--- | :--- |
| **1. `stage_1_jd_dissect` & `stage_2_truth_select`** | `~1.2s` | `● Reading JD & selecting verified nodes from your Truth Ledger…` → `✓ 14 confirmed facts matched to 9 JD must-haves (0 unverified)` |
| **2. Drafting Country-Aligned Bullets** | `~4.5s` | Live-streamed bullets appear progressively with monospace `[F-012]` provenance chips locking in beside each line; active country pack badge (`de_dach · A4 · MM/YYYY`) pinned at top. |
| **3. `stage_3_fact_audit` (Deterministic + Reviewer)** | `~3.5s` | Two-column micro-check: `(a) Entity/Number/Date Match` + `(b) Fresh-Context Reviewer LLM`. |
| **4. `stage_4_typst_compile`** | `~0.8s` | `RenderCV v2.8+ (--network=none)` compiling layout. If page count exceeds country cap (e.g., `2.1 pages > 2p`), transparently logs `Auto-compacting spacing by 4% to fit 2 clean A4 pages… ✓`. |
| **5. `stage_5_ats_qa` (`pdfplumber`)** | `~0.6s` | `✓ 98.6% ATS token recall (target ≥ 95%) · 2 pages · Zero orphan headings`. Transitions seamlessly into Resume Studio Diff View. |

#### Honest Self-Correction Choreography (Trust Multiplier)
If Stage 3's deterministic verifier or Independent Reviewer LLM catches a subtle drift during drafting, JobsAutopilot **never hides the repair**—it surfaces it as visible proof of protection:
- Stage 3 temporarily shifts to **Gate Amber** (`#9A4B06` / `#FBBF24`) with calm status copy:  
  > `⚠ Reviewer caught an unsupported metric ("45% reduction" vs. your confirmed "40%" in F-019) — repairing bullet to match your Truth Ledger…`
- Upon passing the single repair loop, Stage 3 locks **Signal Emerald**:  
  > `✓ Repaired & verified (0 ungrounded claims · 14/14 bullets cited)`
- If a JD must-have has zero supporting fact in the user's ledger, Stage 3 explicitly emits an inline **Gap Question Card** (*"This role requires Airflow. Do you have real experience with Airflow?" `[Yes — Add Fact]` `[No — Leave Off CV]`*) rather than inventing the keyword.

---

### 6.4 Innovation 4 — Side-by-Side Diff & 8-Jurisdiction Country Switcher Studio

Located at `/studio/[docId]`, the Studio pairs surgical editorial control with instant cross-border compliance.

#### A. 8-Jurisdiction Country Switcher Header
A crisp segmented picker + flag/ISO dropdown (`US` · `UK` · `DE` · `NL/EU` · `SG` · `AU` · `IN` · `GULF`) switches deterministic `packages/country-packs/{pack}/` JSON rulesets and re-compiles the Typst PDF in **`< 2 seconds`**:

| Pack ID | Display Label | Paper & Cap | Date / Locale | Signature Compliance Pill Shown in Studio |
| :--- | :--- | :--- | :--- | :--- |
| `us` | `US · Letter` | US Letter (`8.5×11"`) · 1–2p | `MMM YYYY` · `en-US` | `✓ Photo/DOB strictly stripped` · `✓ Quantified impact order` |
| `uk` | `UK · A4` | A4 (`210×297mm`) · 2p | `MMM YYYY` · `en-GB` | `✓ Photo/DOB strictly stripped` · `✓ UK spelling checked` |
| `de_dach` | `DE · Lebenslauf` | A4 · 2p | `MM/YYYY` · `en-GB`/`de-DE` | `⚠ 4-mo gap flagged (>3 mo)` · `✓ CEFR language tags` |
| `nl_eu` | `NL/EU · HSM` | A4 · 1–2p | `MMM YYYY` · `en-GB` | `✓ EU Blue Card / IND HSM eligibility banner` |
| `sg_apac` | `SG · APAC` | A4 · 2p | `MMM YYYY` · `en-GB` | `✓ Work-pass status & notice period toggleable` |
| `au` | `AU · A4` | A4 · 2–3p | `MMM YYYY` · `en-AU` | `✓ Photo/DOB strictly stripped` · `✓ Capability summary` |
| `in` | `IN · A4` | A4 · 1–2p | `MMM YYYY` · `en-GB` | `✓ Skills matrix & certs upfront` · `✓ Photo off default` |
| `gulf_mena` | `Gulf · Opt-In` | A4 · 2p | `MMM YYYY` · `en-GB`/`ar` | `✓ Protected fields hidden (Opt-In drawer)` · `RTL ready` |

#### B. Live Compliance Linter Strip & Split Workspace
- **Compliance Linter Bar (`36px`):** Displays deterministic pass (`Emerald ✓`), caution (`Amber ⚠` clickable to jump to exact line), and hard-forbid (`Crimson ⊘` auto-stripped or blocking export) pills.
- **Left Pane (`Diff & Editor`):**
  - Mode Switch: **`Visual Diff`** (default — compares Master Resume vs. Tailored CV with subtle Emerald insertion washes, Crimson strikethroughs, JD rationale tags, and `[F-###]` provenance chips) · **`Clean Edit`** · **`YAML Mode`** (available in `Command` mode or via toggle: exposes validated `RenderCV` YAML in a lightweight syntax-highlighted `<textarea>`—or MIT `@codemirror/lang-yaml` matching `JA-001` locked dependencies—with live Zod/Pydantic error underlines).
  - **Cover Note Tab (Optional, Off by Default):** ≤150-word grounded cover note built strictly from the same verified `truth_node_ids[]`.
- **Right Pane (`Live Typst PDF Preview`):**
  - Renders actual compiled PDF pages with crisp `1px` paper border, subtle horizontal page-break ruler (`Page 1 of 2 — A4 210×297mm`), zoom controls (`Fit Width`, `100%`, `125%`), and **`[ATS X-Ray]`** toggle (overlays exact plain text extracted by `pdfplumber` alongside the `98.6%` token recall badge).
  - Export Actions: **`[Approve for Apply Relay]`** (Primary Cobalt), **`[Download PDF]`**, **`[Download .docx]`** (`dolanmiu/docx`).

---

### 6.5 Innovation 5 — Mobile-to-Desktop Apply Relay

Chrome MV3 extensions cannot run on mobile browsers. Rather than pretending mobile autofill works poorly, JobsAutopilot splits the workflow cleanly into **Commute Triage on Mobile** → **Precision Apply Session on Desktop** (plus mobile-native T3 Email & T0 Copy Kits).

#### A. Mobile Commute Triage Deck (`/relay` Mobile View)
- Full-bleed single card (`margin-inline: 16px`, `border-radius: 12px`, Level 1 surface) showing Company, `Newsreader` Job Title, Fit Grade Stamp, Ghost Shield, Visa Sponsor Shield, Comp Range, and Top 3 Reasons.
- **Gesture + Mandatory Button Parity (WCAG 2.5.1 / 2.5.7 / 2.5.8):**
  - Drag Right (`> 110px` or velocity `> 500px/s`) → Approve & Queue for Tailoring (Emerald edge glow).
  - Drag Left (`< -110px`) → Skip (Neutral/Crimson edge cue).
  - **Mandatory Persistent Action Bar Directly Below Card (Zero Gesture Required):** Three `≥ 48×48px` labeled touch controls: **`[✕ Skip]`** · **`[Details]`** · **`[✓ Approve]`**. Every swipe action is 100% reachable via single tap.

#### B. Relay Handoff Strip & Three Zero-Friction Handoff Channels
Once ≥1 job is approved on mobile, a sticky Relay Banner appears (`"5 tailored apps ready for your laptop · Est. 6 min"`):
1. **Live Real-Time Sync:** If the user is signed into JobsAutopilot Desktop or the Chrome Extension, the Desktop Rail immediately increments its Relay badge (`5 ready →`) via SSE (`GET /api/v1/relay/stream`).
2. **Scan-to-Resume QR Code:** Opening `jobsautopilot.co/relay` on desktop displays a rotating 90-second QR code; scanning from mobile launches `/relay/[token]` and instantly populates the Desktop Apply Session with all tailored PDFs pre-loaded.
3. **15-Minute Single-Use PKCE Magic Relay Link:** Tap **`[Send Laptop Link]`** → dispatches a clean `resend/react-email` message or OS Share Sheet link valid for 15 minutes (short-lived single-use PKCE authorization code, zero session bearer token in URL).

#### C. Mobile-Native Apply Paths (Zero Extension Dependency)
- **T3 Guided Email Apply:** For postings with a hiring email, opens a clean mobile sheet showing Truth-Ledger-grounded subject & ≤150-word body, auto-BCC `<uid_token>@track.jobsautopilot.co`, 1-tap PDF download/share, and **`[Open in Mail App]`** + **`[Mark as Sent]`**.
- **T0 Guided Copy Kit (Singpass / MyCareersFuture & Unsupported Portals):** Displays an explicit trust header (*"Singpass & government portals require your direct login — JobsAutopilot never automates Singpass."*), followed by single-tap `48px` copy rows (`Full Name`, `Tailored Summary`, `Notice Period`, `Expected Salary`, `Tailored PDF File`) and **`[Open Posting on MyCareersFuture ↗]`** + **`[Log as Applied]`**.

---

### 6.6 Innovation 6 — Chrome Extension Shadow DOM Floating HUD (`wxt-dev/wxt` MV3)

The Chrome Extension runs locally from the candidate's own residential IP (eliminating datacenter-IP flags like Greenhouse Real Talent / IPQS) and enforces a **hard architectural human-in-the-loop gate**.

#### A. Complete Tailwind CSS v4 Closed Shadow DOM Isolation & CSP-Safe `@property` Hoisting Recipe

Third-party ATS portals (Workday, Greenhouse, Lever, Ashby, SmartRecruiters, Recruitee, Personio) ship aggressive global resets (`font-size: 10px`, `!important` box-sizing, hostile z-index stacks) AND strict Content Security Policies (`style-src` without `'unsafe-inline'`). Additionally, **Tailwind CSS v4 relies heavily on CSS `@property` registrations** (`--tw-border-style`, `--tw-ring-shadow`, `--tw-shadow`, `--tw-translate-x`, etc.), which browsers **ignore when declared solely inside a Shadow Root**.

> **CSO Security & CSP Invariants (Non-Negotiable):**
> 1. **Closed ShadowRoot (`mode: 'closed'`):** Hostile or analytics-heavy ATS scripts on the host page MUST NOT be able to traverse `host.shadowRoot` to scrape displayed candidate PII, confirmed `truth_nodes`, tailored answers, or HUD telemetry. Keeping `shadow` closed inside the content script closure makes `host.shadowRoot === null` from the page world.
> 2. **CSP-Safe `document.adoptedStyleSheets` Hoisting:** NEVER inject an inline `<style>` element into `document.head` — strict Workday/Greenhouse `style-src` CSP policies block inline `<style>` tags and log CSP violations. Always register hoisted `@property` rules via Constructable Stylesheets (`document.adoptedStyleSheets = [...document.adoptedStyleSheets, propSheet]`).
> 3. **Per-Origin Optional Host Permissions:** Never request blanket `<all_urls>`. Before injecting the HUD on any newly encountered ATS origin, request minimal per-origin scope from a user click gesture via `chrome.permissions.request({ origins: [origin + '/*'] })`.

Frontend/extension engineers MUST implement the exact `mount-isolated-hud.ts` pattern below (compiling `hud.css` from canonical `packages/ui/src/styles/tokens.css`):

```ts
// apps/extension/ui/mount-isolated-hud.ts
import hudCssText from './hud.css?inline';

const HOST_TAG = 'jobsautopilot-hud-root';
let hoistedPropertySheet: CSSStyleSheet | null = null;

/**
 * Requests minimal per-origin host permission on user gesture (never <all_urls>).
 */
export async function ensureOriginPermission(origin: string): Promise<boolean> {
  const pattern = `${origin}/*`;
  const hasPermission = await chrome.permissions.contains({ origins: [pattern] });
  if (hasPermission) return true;
  return chrome.permissions.request({ origins: [pattern] });
}

/**
 * Extracts all @property at-rules from compiled Tailwind v4 CSS so they
 * register on the document root (browser spec requirement) via CSP-safe
 * Constructable Stylesheets, while keeping every visual rule 100% isolated
 * inside the closed shadowRoot.adoptedStyleSheets.
 */
function splitTailwindV4Properties(css: string): {
  propertyRules: string;
  scopedCss: string;
} {
  const propBlocks: string[] = [];
  const scopedCss = css.replace(/@property\s+--[^{]+\{[^}]*\}/g, (match) => {
    propBlocks.push(match);
    return '';
  });
  return { propertyRules: propBlocks.join('\n'), scopedCss };
}

export function mountIsolatedHud(
  mountPoint: HTMLElement = document.documentElement,
  density: 'calm' | 'command' = 'calm',
  theme: 'light' | 'dark' = 'light',
  dir: 'ltr' | 'rtl' = 'ltr'
): { host: HTMLElement; shadow: ShadowRoot; appRoot: HTMLDivElement } {
  const { propertyRules, scopedCss } = splitTailwindV4Properties(hudCssText);

  // 1. Hoist @property rules ONCE via CSP-safe document.adoptedStyleSheets
  //    (NEVER append <style> to document.head — blocked by strict Workday/GH CSP)
  if (propertyRules) {
    if (!hoistedPropertySheet) {
      hoistedPropertySheet = new CSSStyleSheet();
      hoistedPropertySheet.replaceSync(propertyRules);
    }
    if (!document.adoptedStyleSheets.includes(hoistedPropertySheet)) {
      document.adoptedStyleSheets = [
        ...document.adoptedStyleSheets,
        hoistedPropertySheet,
      ];
    }
  }

  // 2. Create Shadow Host with mode: 'closed' (CSO invariant: prevents host ATS
  //    scripts from reading host.shadowRoot to scrape candidate PII or drafts)
  const host = document.createElement(HOST_TAG);
  host.style.cssText =
    'position:fixed;inset-block-start:16px;inset-inline-end:16px;z-index:2147483640;display:block;';
  const shadow = host.attachShadow({ mode: 'closed' });

  // 3. Constructable Stylesheet via adoptedStyleSheets (zero FOUC, zero bleed)
  const resetAndTokens = `
    :host {
      all: initial;
      color-scheme: ${theme};
      font-size: 16px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    *, *::before, *::after {
      box-sizing: border-box;
    }
  `;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`${resetAndTokens}\n${scopedCss}`);
  shadow.adoptedStyleSheets = [sheet];

  // 4. Mount React root carrying theme, density, and RTL direction
  const appRoot = document.createElement('div');
  appRoot.id = 'ja-hud-app';
  appRoot.setAttribute('data-theme', theme);
  appRoot.setAttribute('data-density', density);
  appRoot.setAttribute('dir', dir);
  shadow.appendChild(appRoot);

  mountPoint.appendChild(host);
  return { host, shadow, appRoot };
}
```

#### B. Host-Page Semantic Field Rings & Honeypot Protection
Before mapping any input, the extension runs a strict **CSS-Honeypot Visibility Filter** (skipping any input with `display:none`, `visibility:hidden`, `opacity:0`, `offsetWidth <= 1`, `aria-hidden="true"`, or off-viewport trap coordinates so bot-trap honeypots are NEVER touched). Visible mapped inputs receive non-destructive semantic outlines + floating compact status tags:

| Field Classification | Host-Page Visual Ring | Floating Micro-Badge | User Interaction |
| :--- | :--- | :--- | :--- |
| **Verified Ledger / AnswerBook Fill** | `1.5px solid #0B704E` (Light) / `#34D399` (Dark) | `✓ Verified · F-004` | Auto-filled via native property setter + React/SPA synthetic events (`input`/`change`/`blur`). |
| **AI-Drafted Custom Screening Answer** | **`2px solid #B45309`** (Light) / **`#F59E0B`** (Dark) | `⚠ Review AI Draft` | Populated from Truth Ledger + JD. Inline micro-toolbar offers `[Confirm ✓]` `[Shorter]` `[Clear]`. |
| **Sensitive / Legal / EEO / Signature** | `2px dashed #1849D6` (Light) / `#5B8BFF` (Dark) | `Your Input Required` | **NEVER auto-answered** (EEO, disability, criminal record, legal attestations, visa nuances, signatures). HUD scrolls directly to field (`scroll-margin-block: 88px`). |
| **Unmapped / Partial Field** | `1.5px dashed #5F6775` (Light) / `#828CA0` (Dark) | `Needs Manual Entry` | Surfaces matching Copy-Chip inside HUD for 1-click paste. |

#### C. 4-Item Pre-Flight Checklist & Mandatory Human Submit Gate
Inside the `344px` HUD panel:
1. **`[✓] Tailored CV Attached`** — Shows exact file name injected via `DataTransfer` (`Vishnu_Medara_Stripe_DE_A4.pdf · 98.6% ATS parse`).
2. **`[✓] Standard Profile Mapped`** — Count (`11 of 11 verified fields filled`). Clickable to highlight fields.
3. **`[⚠] AI-Drafted Answers Reviewed`** — Count (`0 of 2 reviewed`). Clicking cycles scroll smoothly (`scroll-margin-block: 88px`) to each Amber-ringed `<textarea>` until user clicks `[Looks Good ✓]` or edits it.
4. **`[●] Sensitive / Legal Questions`** — Count (`1 remaining`). Clicking scrolls directly to the Cobalt-ringed field.

**HARD INVARIANT — MANDATORY HUMAN SUBMIT GATE:**
- The extension codebase contains **zero `.click()` calls targeting Submit / Apply buttons** and zero automated CAPTCHA solvers.
- When items 1–4 are complete, the HUD footer transforms into a calm Signal Emerald status bar:
  > **`✓ Pre-flight complete`** — *Review the page and click the employer's **Submit Application** button when ready.*
- **Post-Submit `MutationObserver` Confirmation:** When the ATS renders its confirmation banner or redirects to `/confirmation` / `/thank-you`, the HUD detects it, fires `POST /api/v1/applications/confirm` (archiving exact PDF SHA-256 + timestamp), shows a calm confirmation card (`Applied to Stripe · Logged to Tracker`), and renders a single Cobalt CTA: **`[Next Queued Job (2 of 5) →]`**.

---

### 6.7 Full Career Lifecycle Module UX Specifications

| Lifecycle Module | Route / Surface | Exact UX Architecture & Key Components |
| :--- | :--- | :--- |
| **Post-Apply Tracker Kanban & Table** | `/tracker` | Dual view toggle: **Kanban (`clauderic/dnd-kit`)** across 6 canonical lanes (`Approved`, `Applied`, `Screening / OA`, `Interview`, `Offer`, `Closed [Rejected / Ghosted / Withdrawn]`) + **Sortable Table (`TanStack/table`)**. Keyboard-accessible move menu on every card (`Move to…` — WCAG 2.5.7). Pinned header chip displays user's Zero-CASA email alias **`<uid_token>@track.jobsautopilot.co`** (`[Copy Alias]` + 30-second Gmail/Outlook filter helper) so employer replies auto-tag cards (`Interview Invite detected · 14m ago`). Automated calm Day-7 / Day-14 follow-up draft nudges. Clicking any card displays the exact immutable tailored PDF version sent. |
| **1-Click Interview Prep Dossier** | `/tracker/[appId]/prep` | Auto-unlocks when a role reaches `Interview` (or triggered manually). 4-tab briefing sheet: **(1) Submitted CV Snapshot** (so candidate knows exact bullets interviewer holds), **(2) JD Gap Probe** (likely tough questions targeting missing skills), **(3) Truth-Ledger STAR Cards** (verified `F-###` stories structured as Situation/Task/Action/Result), and **(4) Phase 2 Voice Mock Practice** (`livekit/agents` compact cockpit waveform, live transcript, post-turn rubric feedback, clearly marked *"AI Practice Session · EU AI Act Art. 50"*). |
| **Offer & Multi-Currency Negotiation Calculator** | `/offers` | Financial-ledger comparison grid (`JetBrains Mono` `tnum` everywhere) comparing up to **3 concurrent offers** across currencies (`USD`, `GBP`, `EUR`, `SGD`, `AED`, `SAR`, `INR`, `AUD`, `CAD`). Rows: Base Salary, Annual Bonus, Equity/RSU 4-yr Vesting (with conservative/base/upside scenario toggle), Sign-On, Relocation, Estimated Tax & Net Monthly Take-Home, and FX-Normalized Purchasing Power Parity baseline. Includes a 1-click **Grounded Counter-Offer Script** drawer citing confirmed competing metrics & Truth Ledger impact. |
| **Insider Connections Warm Referral Drawer** | Slide-over on `/queue`, `/jobs/[id]`, `/referrals` | Zero-scraping, candidate-owned workflow: cross-matches target employer against the candidate's confirmed `truth_nodes` (shared past employers, universities, certifications) to prompt specific warm outreach targets (*"You worked at Grab (2021–2023) — search your own network for ex-Grab engineers now at Stripe"*) + 1-click editable ≤120-word referral message templates (plain, human tone, never spammy). |
| **Free Viral Lead Magnet Tools** | `/tools/visa-checker`, `/tools/ghost-check`, `/tools/linkedin-audit`, `/tools/cv-lint` | **Zero login wall.** Identical `Archival Vellum` editorial aesthetic so conversion feels seamless. (1) **Official Visa Sponsor Checker** (instant search across UK Home Office, US USCIS/DOL, NL IND, CA LMIA, IE DETE, AU FOI/ABF + SG COMPASS guide), (2) **Ghost-Job Risk Analyzer** (paste any JD URL/text), (3) **LinkedIn 14-Point Profile Audit** (upload LinkedIn PDF export or paste sections → 14 concrete scored checks), (4) **Multi-Country CV Linter**. Each tool concludes with one calm CTA: *"Save this to your Truth Ledger — free Aim account."* |
| **B2B2C Cohort Dashboard (Aggregate-Only Privacy UI)** | `/org/[slug]` | Dedicated console for universities, bootcamps, and layoff outplacement sponsors (`$15–$25/seat`). Persistent Emerald **Privacy Shield Banner** pinned at top: *"Aggregate Analytics Only — Individual resumes and private applications are never visible to administrators."* Displays seat allocation, invite link/CSV issuer, and aggregate cohort funnel (`Active Learners`, `Ledger Completion %`, `Avg Fit Grade`, `Self-Reported Interviews`). **Consent-Gated Coach Mode:** Learners can explicitly toggle *"Share profile with Career Coach [Name] for 14 days"* (revocable in 1 click); coach view opens with a Cobalt consent-expiry pill (`Read + Suggest Edits · Expires Dec 17`). |

---

## 7. Complete 12-Screen Inventory & Build-Ready ASCII Wireframe Geometries

### 7.1 Canonical 12-Screen Inventory

| # | Screen & Route | Product Loop | Desktop Geometry (`≥1024px`) | Mobile Geometry (`<768px`) | Primary Components & States |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **01** | **Editorial Home & Free Tools** (`/` · `/tools/*`) | Discovery Wedge | Editorial `1200px` centered canvas; live interactive Visa/Ghost/LinkedIn tools | Single-column `Calm` flow; `48px` inputs & CTAs | Live Sponsor Search, Ghost Analyzer, 14-Pt LinkedIn Audit, Transparent Pricing Table |
| **02** | **Onboarding & Verification** (`/onboarding`) | Loop 1 · Onboard | Centered `720px` archival sheet + top 4-step progress bar | Full-bleed swipe/button verification cards | Upload Dropzone, `docling` Progress, Role Fact Deck (`<4m`), 8 Open Questions, PDPC/GDPR Consent |
| **03** | **Today Briefing** (`/today`) | Loop 3 · Daily Start | 2-col asymmetric bento (New A/B digest + Relay/Pipeline pulse) | Stacked single-column cards | New A/B Count, Relay Ready Bar, Daily Safety Cap Gauge (`4/15 today`), Quick Paste-JD |
| **04** | **Aim Queue Triage** (`/queue`) | Loop 3 · Find | Split-pane (`38%` virtualized list / `62%` Dossier) + `440px` Skipped Drawer | Redirects/adapts to Commute Triage Deck + List Toggle | 3-Signal Strip, 10-Dim Fit Rubric, `J/K/A/S/B/Space/W`, "Why We Skipped" Drawer |
| **05** | **Deep Job Dossier** (`/jobs/[id]`) | Loop 3 · Inspect | `68ch` JD prose column + `360px` sticky Rubric/Visa/Ghost/Insider rail | Tabbed mobile sheet (`Score`, `JD`, `Visa`, `Insider`) | Full JD, Gap Question Inline Resolver, Official Sponsor Evidence, Insider Drawer |
| **06** | **Master Truth Ledger** (`/ledger`) | Loop 2 · Understand | Role/Type filter rail (`240px`) + Ledger Cards + Evidence Inspector | Accordion by role + `48px` Add/Verify button | `truth_nodes` CRUD, Unconfirmed Amber Queue, Evidence Uploads, JSON Resume Export |
| **07** | **Resume Studio & Live Theater** (`/studio/[docId]`) | Loop 4 · Tailor | 3-pane (`≥1440px`: JD Pills `22%` · Diff/YAML `42%` · Typst PDF `36%`) or 2-pane | Tabbed (`Diff` / `PDF Preview` / `Country Rules`) | 5-Stage SSE Live Theater, 8-Country Switcher, Linter Strip, Magnetic Provenance, New Claim Guard |
| **08** | **Apply Relay & Copy Kits** (`/relay` · `/relay/[token]`) | Loop 5 · Apply | Desktop Apply Session launcher + Scan-to-Resume QR + Queue sequence | Commute Swipe Deck + `48px` Button Parity + T3 Email / T0 Copy Kit | Framer Swipe Deck, 15-min PKCE Magic Link, Singpass/MCF Copy Kit, T3 Mail Draft |
| **09** | **Extension Floating HUD** (`chrome-extension://hud`) | Loop 5 · HITL Fill | `344px` Shadow DOM Floating HUD (`inset-inline-end: 16px`) + host rings | N/A (Desktop Chrome/Edge/Arc MV3 only) | `@property`-hoisted Tailwind v4 Shadow DOM, 4-Item Flight Checklist, Zero Auto-Submit Gate |
| **10** | **Tracker & Interview Prep** (`/tracker` · `/tracker/[appId]/prep`) | Loop 6 · Track | 6-col `dnd-kit` Kanban OR `TanStack/table` + Interview Dossier drawer | Compact grouped list by stage + swipeable prep tabs | Email Alias Chip, Auto-Parsed Status Pills, Sent CV Snapshot, STAR Cards, Phase 2 Voice Mock |
| **11** | **Offers, Skill-Gap & Radar** (`/offers`) | Loop 6 · Learn & Retain | Multi-currency comparison table + Negotiation Script drawer + Radar feed | Horizontal-scroll pinned-first-col table + vertical cards | FX/Tax Comp Calculator, Counter-Offer Script, Skill-Gap Roadmap, `$5/mo` Career Radar |
| **12** | **Settings, Billing & B2B2C Org** (`/settings` · `/billing` · `/org/[slug]`) | Control & Trust | `220px` settings sub-nav + `720px` content sheet (or `1280px` Org Analytics) | Stacked settings list + full-width pass cards | Caps & Shortcut Toggle (WCAG 2.1.4), Privacy Export/Delete, Sprint Pass Meter, Aggregate Org UI |

---

### 7.2 Build-Ready ASCII Wireframe Geometries

#### Wireframe 1 — Desktop Aim Queue Split-Pane (`1440×900`, `Command` Mode)

```
┌──────────────────┬──────────────────────────────┬────────────────────────────────────────────────────────┐
│ RAIL (236px)     │ AIM QUEUE RAIL (456px / 38%) │ JOB DOSSIER INSPECTOR (748px / 62%)                    │
│ [◎ JobsAutopilot]│ Search / Filter   [⌘K Paste] │ ┌────────────────────────────────────────────────────┐ │
│ [SG▾] [⌘K]       │ ──────────────────────────── │ │ Senior Platform Engineer · Stripe        [A · 91●] │ │
│                  │ RECOMMENDED (14 A/B)    Sort▾│ │ Singapore (Hybrid) · S$14,500–17,200/mo · Direct   │ │
│  Today           │ ┌──────────────────────────┐ │ ├──────────────────┬───────────────┬─────────────────┤ │
│ ▌Aim Queue   14  │ │▌A·91● Stripe             │ │ │ FIT SCORE  91/100│ GHOST SHIELD  │ VISA SPONSOR    │ │
│  Truth Ledger 2⚠ │ │ Senior Platform Engineer │ │ │ ● Strong Match   │ ✓ Low Risk    │ ⓘ SG COMPASS    │ │
│  Resume Studio   │ │ S$14.5k–17.2k · Low · SG │ │ │ +3 Top Reasons   │ 3d · GH API   │ Guidance Only   │ │
│  Tracker     11  │ └──────────────────────────┘ │ │ Lever: +Terraform│ 0 reposts     │ (No public EP)  │ │
│  Offers & Radar  │  B·84◐ Adyen                 │ └──────────────────┴───────────────┴─────────────────┘ │
│                  │  Staff Payments Eng · NL ✓IND│ [Fit Breakdown]  [Full JD]  [Company/Visa]  [Insiders] │
│                  │ ──────────────────────────── │ ────────────────────────────────────────────────────── │
│                  │  A·88● Wise                  │ WHY THIS SCORE (Deterministic 10-Dim Rubric)   [Why?]  │
│                  │  Backend Tech Lead · UK ✓HO  │  Must-Have Skills   ██████████░  18/20  (8/9 verified) │
│                  │ ──────────────────────────── │  Role & Seniority   █████████░░  14/15  (7.5 yrs fit)  │
│                  │  B·79◐ Grab                  │  Evidence Strength  █████████░░   7/8   (6 metrics)    │
│                  │  Principal SRE · SG          │  Ghost Risk Penalty ───────────   0     (Clean direct) │
│                  │ ──────────────────────────── │                                                        │
│                  │ ▸ Stretch Matches (C) · 6    │ SINGLE BIGGEST LEVER (+6 pts -> 97)                    │
│ ──────────────── │                              │ ┌────────────────────────────────────────────────────┐ │
│ ● Ext: Ready     │                              │ │ Missing: Multi-region Terraform modules            │ │
│ ▸ Relay: 5 ready │                              │ │ Have real experience? [+ Add Confirmed Fact]       │ │
│ Sprint:  96/120  │ ──────────────────────────── │ └────────────────────────────────────────────────────┘ │
│ [Cmd+.] Command  │ ⊘ Skipped 47 today  [Review W│ ────────────────────────────────────────────────────── │
│ Settings         │                              │ [S Skip] [B Block] [Space Rubric]   [A Approve & Tailor]│
└──────────────────┴──────────────────────────────┴────────────────────────────────────────────────────────┘
```

#### Wireframe 2 — Side-by-Side Diff, 8-Country Switcher & Magnetic Provenance Studio (`1440×900`)

```
┌────┬─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ 56 │ ← Stripe · Senior Platform Eng    COUNTRY: [US] [UK] [DE] [NL] [●SG APAC▾] [AU] [IN] [Gulf]  [⌘K]  │
│ px │ LINTER: [✓ A4 · 2p max] [✓ Work-pass banner ON] [✓ en-GB] [✓ 0 hallucinations · 14/14 cited]        │
├────┼──────────────────────┬───────────────────────────────────────────┬──────────────────────────────────┤
│Rail│ JD PILLS (22%/304px) │ VISUAL DIFF & PROVENANCE (42%/580px)      │ LIVE TYPST PDF PREVIEW (36%/500) │
│Icon│                      │ [●Visual Diff] [Clean Edit] [YAML] [Cover]│ [●PDF] [ATS X-Ray: 98.6%✓] [100%]│
│Only│ MUST-HAVE COVERAGE   │ ───────────────────────────────────────── │ ┌──────────────────────────────┐ │
│    │ ┌──────────────────┐ │ EXPERIENCE · Grab Holdings (2021–2024)    │ │  VISHNU MEDARA               │ │
│ ◎  │ │▌Kafka Pipelines  │◄┼─┐ ┌─────────────────────────────────────┐ │ │  Singapore PR · Notice: 30d  │ │
│ ▤  │ │  Matched [F-042] │ │ └─┤▌Engineered Kafka event bus cutting  │ │ │  ──────────────────────────  │ │
│ ✦  │ └──────────────────┘ │   │ p99 order latency 40% (140ms→84ms)  │ │ │  EXPERIENCE                  │ │
│ ◧  │  [✓ Go / Microsvc  ] │   │ across 12M daily events. [F-042✓]   │ │ │  Grab Holdings · Staff Eng   │ │
│ ⊞  │  [✓ PostgreSQL     ] │   └─────────────────────────────────────┘ │ │  • Engineered Kafka event... │ │
│ ◈  │  [⚠ Terraform (Gap)] │   • Led 6-engineer platform squad...      │ │ │  • Led 6-engineer squad...   │ │
│    │                      │     [+Reframed for "Technical Leadership"]│ │ │                              │ │
│    │ LINKED FACT NODE     │                                           │ │ │  ── Page 1 / 2 (A4) ───────  │ │
│    │ ┌──────────────────┐ │   • Migrated payment auth to Kubernetes   │ │ │  EDUCATION & CERTIFICATIONS  │ │
│    │ │✓ F-042 Confirmed │ │     1.31 zero-downtime clusters.          │ │ │  ...                         │ │
│    │ │ "Built Kafka..." │ │   ┌─⚠ NEW CLAIM GUARDRAIL ──────────────┐ │ └──────────────────────────────┘ │
│    │ │ Evid: CV + User  │ │   │ 'Kubernetes 1.31' not in Truth      │ │                                  │
│    │ │ Verified Nov 28  │ │   │ Ledger. Export locked until resolved│ │ ──────────────────────────────── │
│    │ └──────────────────┘ │   │ [Confirm as Fact F-089] [Revert]    │ │ [↓ PDF] [↓ .docx] [Approve→Relay]│
└────┴──────────────────────┴───┴─────────────────────────────────────┴─┴──────────────────────────────────┘
```

#### Wireframe 3 — Mobile Commute Swipe Deck with Mandatory `48×48px` Button Parity (`390×844`, `Calm` Mode)

```
┌──────────────────────────────────────┐  390px viewport
│ 9:41                         5G  92% │
├──────────────────────────────────────┤  52px sticky header
│ Aim Queue (14)          [Paste] [☰]  │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │  358px card (16px inline margin)
│ │ [A · 91 ●]   ✓ Low Ghost Risk    │ │
│ │                                  │ │
│ │ Senior Platform Engineer         │ │  Newsreader 22px (weight 500)
│ │ Stripe · Singapore (Hybrid)      │ │
│ │ S$14,500 – S$17,200 / mo         │ │  JetBrains Mono tnum
│ │                                  │ │
│ │ ⓘ SG COMPASS Guidance Only       │ │
│ │ ──────────────────────────────── │ │
│ │ Why it's an A match:             │ │
│ │ ✓ 8 of 9 required skills verified│ │
│ │ ✓ Latency metrics match JD (F-042│ │
│ │ ✓ Direct Greenhouse posting (3d) │ │
│ │                                  │ │
│ │ Gap lever: Terraform (+6 pts)    │ │
│ │                                  │ │
│ │    ← Swipe or use buttons →      │ │
│ └──────────────────────────────────┘ │
│                                      │
│  ┌────────┐  ┌────────┐  ┌────────┐  │  Mandatory WCAG 2.5.1 / 2.5.8
│  │ ✕ Skip │  │Inspect │  │✓Approve│  │  touch controls (≥ 48×48px each)
│  │ (48px) │  │ (48px) │  │ (48px) │  │
│  └────────┘  └────────┘  └────────┘  │
│                                      │
│ ┌──────────────────────────────────┐ │  Relay Handoff Banner
│ │ 5 ready for Laptop · [Send Link] │ │  (15-min PKCE or QR sync)
│ └──────────────────────────────────┘ │
├─────────┬─────────┬─────────┬────────┤  56px + env(safe-area-inset-bottom)
│ ● Queue │  Relay  │ Ledger  │Tracker │  4-Tab Bottom Bar (48×48px targets)
└─────────┴─────────┴─────────┴────────┘
```

#### Wireframe 4 — Chrome Extension Shadow DOM Floating HUD on Employer ATS (`1440×900`)

```
┌──────────────────────────────────────────────────────────────────────┬───────────────────────────────────┐
│ HOST ATS PAGE: boards.greenhouse.io/stripe/jobs/7842102              │ SHADOW DOM HUD (344px, fixed)     │
│                                                                      │ ┌───────────────────────────────┐ │
│  Apply for Senior Platform Engineer                                  │ │ ⋮⋮ ◎ JobsAutopilot   [—] [×] │ │
│                                                                      │ │ Stripe · GH T1 Adapter · 1/5  │ │
│  First Name *                                                        │ ├───────────────────────────────┤ │
│  ┌───────────────────────────────────────┐ [✓ Verified · F-001]      │ │ PRE-FLIGHT CHECKLIST   (2/4)  │ │
│  │ Vishnu                                │ (1.5px Emerald Ring)      │ │ ✓ CV Attached (Stripe_SG.pdf) │ │
│  └───────────────────────────────────────┘                           │ │ ✓ Standard Fields (11/11)     │ │
│                                                                      │ │ ⚠ AI Drafts to Review (1)   → │ │
│  Resume/CV *                                                         │ │ ● Sensitive Questions (1)   → │ │
│  ┌───────────────────────────────────────┐ [✓ Attached · 98.6% ATS]  │ ├───────────────────────────────┤ │
│  │ Vishnu_Medara_Stripe_SG_A4.pdf (142KB)│ (DataTransfer API)        │ │ ACTIVE REVIEW ITEM            │ │
│  └───────────────────────────────────────┘                           │ │ Custom Q: "Why Stripe?"       │ │
│                                                                      │ │ Grounded in: [F-042] [F-019]  │ │
│  Why do you want to work at Stripe? *                                │ │ [Confirm Draft ✓]  [Shorter]  │ │
│  ┌───────────────────────────────────────┐ [⚠ Review AI Draft]       │ ├───────────────────────────────┤ │
│  │ Scaling payment ledger reliability... │ (2px Amber Ring #D97706)  │ │ SAFETY RAILS ACTIVE           │ │
│  │ ...building on 40% latency work.      │ [Confirm ✓] [Shorter]     │ │ • Zero auto-submit enforced   │ │
│  └───────────────────────────────────────┘                           │ │ • Residential IP (your Chrome)│ │
│                                                                      │ │ • Daily cap: 4 / 15 apps      │ │
│  Work Authorization & Legal Attestation *                            │ ├───────────────────────────────┤ │
│  ┌ - - - - - - - - - - - - - - - - - - - ┐ [Your Input Required]     │ │ ⚠ Complete 2 highlighted      │ │
│  │ Select option ▾                       │ (2px Dashed Cobalt Ring)  │ │   items, then click the       │ │
│  └ - - - - - - - - - - - - - - - - - - - ┘                           │ │   employer's Submit button.   │ │
│                                                                      │ │   (Zero auto-click on Submit) │ │
│  [ Submit Application ]  ◄── HUMAN CLICKS ONLY (NEVER AUTO-CLICKED)  │ └───────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┴───────────────────────────────────┘
```

#### Wireframe 5 — Post-Apply Tracker Kanban & Multi-Currency Offer Calculator (`1440×900`)

```
┌────┬─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ 56 │ TRACKER PIPELINE   [●Kanban] [Table]    Track Alias: u_8k2p@track.jobsautopilot.co [Copy]           │
│ ├──────────────────┬──────────────────┬──────────────────┬──────────────────┬─────────────────────────┤
│ │ APPLIED (6)      │ SCREENING/OA (3) │ INTERVIEW (2)    │ OFFER (2)        │ CLOSED (4)              │
│ │ ┌──────────────┐ │ ┌──────────────┐ │ ┌──────────────┐ │ ┌──────────────┐ │ ┌─────────────────────┐ │
│ │ │ Stripe       │ │ │ Adyen (NL)   │ │ │ Wise (UK)    │ │ │ Grab (SG)    │ │ │ Acme · Ghosted (21d)│ │
│ │ │ Sr Platform  │ │ │ Staff Eng    │ │ │ Tech Lead    │ │ │ S$192k TC    │ │ └─────────────────────┘ │
│ │ │ PDF v2 · 2d  │ │ │ ✉ OA Invite  │ │ │ ✉ Panel Thu  │ │ │ [Compare →]  │ │ *(+ Approved lane)*     │
│ │ │ [Move ▾]     │ │ │ [Prep Sheet] │ │ │ [1-Click Prep│ │ └──────────────┘ │                         │
│ │ └──────────────┘ │ └──────────────┘ │ └──────────────┘ │ ┌──────────────┐ │                         │
│ │ ┌──────────────┐ │                  │                  │ │ Monzo (UK)   │ │                         │
│ │ │ Datadog · 8d │ │                  │                  │ │ £138k TC     │ │                         │
│ │ │ ⏰ Follow-up │ │                  │                  │ │ [Compare →]  │ │                         │
│ │ └──────────────┘ │                  │                  │ └──────────────┘ │                         │
├────┴──────────────────┴──────────────────┴──────────────────┴──────────────────┴─────────────────────────┤
│ OFFER & MULTI-CURRENCY NEGOTIATION CALCULATOR (/offers · Up to 3 Offers)     Normalize Currency: [SGD ▾] │
│ ┌────────────────────┬─────────────────────────┬─────────────────────────┬─────────────────────────────┐ │
│ │ COMPONENT (tnum)   │ OFFER A: Grab (SG)      │ OFFER B: Monzo (UK)     │ DELTA (Normalized SGD)      │ │
│ ├────────────────────┼─────────────────────────┼─────────────────────────┼─────────────────────────────┤ │
│ │ Base Salary        │ S$156,000 / yr          │ £112,000 (S$191,520)    │ +S$35,520 (+22.8%)          │ │
│ │ Annual Equity/RSU  │ S$36,000 / yr (4y)      │ £18,000  (S$30,780)     │ -S$5,220                    │ │
│ │ Sign-On / Reloc    │ S$0                     │ £8,000   (S$13,680)     │ +S$13,680                   │ │
│ │ Est. Net Monthly   │ S$11,840 / mo (low tax) │ £6,120   (S$10,465/mo)  │ Grab +S$1,375/mo net cash   │ │
│ └────────────────────┴─────────────────────────┴─────────────────────────┴─────────────────────────────┘ │
│ [Draft Grounded Counter-Offer Email (citing F-042 & competing net cash)]     [Switch to $5/mo Radar →]   │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Component Token Specification Table & Interactive States Matrix

All components wrap **`shadcn-ui/ui`** (Radix primitives, MIT) styled exclusively via the CSS variables in Section 3.4 and **CSS Logical Properties** (Section 10.2). No component may hardcode hex colors or physical `left`/`right` properties.

### 8.1 Canonical Component Token Specification

| Component | Height (`Calm` / `Command`) | Padding (`inline` / `block`) | Radius | Surface / Border / Ink | Typography & Icon | ARIA & Focus Contract |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary CTA Button** | `44px` (`48px` touch) / `32px` | `16px` / `0` (`12px` Command) | `6px` | `--signal-cobalt-btn` / none / `#FFFFFF` (`--ink-primary` dark) | `type-label` (`550`), `16px` icon | `<button>`, `focus-visible` 2px ring + 2px offset |
| **Secondary / Ghost Button** | `44px` (`48px` touch) / `32px` | `14px` / `0` (`10px` Command) | `6px` | `--bg-surface` / `1px --border-strong` / `--ink-primary` | `type-label` (`500`), `16px` icon | `aria-busy` spinner keeps width stable (zero layout jitter) |
| **Destructive Button** | `44px` (`48px` touch) / `32px` | `14px` / `0` | `6px` | `--signal-crimson-tint` / `1px --signal-crimson-border` / `--signal-crimson` | `type-label` (`550`) | Requires Undo toast (`5s`) or typed confirmation modal |
| **Text / Select Input** | `44px` / `32px` | `14px` / `0` (`10px` Command) | `6px` | `--bg-surface` / `1px --border-strong` / `--ink-primary` | `type-body` (`400`) | `<label htmlFor>`, `aria-invalid`, `aria-describedby` error |
| **Fit Grade Stamp (`A`–`F`)** | `28px` / `24px` | `8px` / `2px` | `4px` | Grade tint / `1px` Grade border / Grade ink (§3.3) | `type-telemetry-sm` (`600`), geometric dot | `aria-label="Fit grade A, 91 out of 100, strong match"` |
| **Ghost / Visa Shield Pill** | `26px` / `22px` | `8px` / `2px` | `4px` | Semantic tint / `1px` semantic border / semantic ink | `type-caption` (`550`), `14px` shield icon | Clickable trigger for evidence popover (`aria-expanded`) |
| **Provenance Chip (`F-042`)** | `22px` / `20px` | `6px` / `1px` | `4px` | `--signal-emerald-tint` / `1px --signal-emerald-border` / `--signal-emerald` | `type-telemetry-sm` (`500`) | `<button>` focusing linked Truth Node (`aria-controls`) |
| **Aim Queue Job Row** | `88px` / `52px` | `16px` / `12px` (`12px` / `8px` Cmd) | `6px` | `--bg-surface` (active: `--signal-cobalt-tint` + `2px` inline-start Cobalt bar) | `type-heading-sm` + `type-caption` | `role="option"`, `aria-selected`, roving tabindex |
| **Fact Verification Card** | Auto (`min 124px`) | `20px` (`12px` Command) | `8px` | `--bg-surface` / `1px --border-default` (unconfirmed: `2px` inline-start Amber) | `type-body` + highlighted `tnum` metrics | Grouped under `<section aria-labelledby>` role header |
| **Country Switcher Pill** | `36px` / `28px` | `10px` / `0` | `6px` | `--bg-subtle` (active `--bg-surface` + `1px --border-strong`) | `type-telemetry-sm` + ISO code | `role="radiogroup"` or accessible Radix `Select` |
| **Modal / `Cmd+K` Palette** | Max `80dvh` | `20px` header/body | `12px` | `--bg-elevated` / `1px --border-strong` / `--elev-3` | `type-heading-md` | `role="dialog"`, `aria-modal="true"`, focus trap + `Esc` |
| **Slide-Over Drawer** | `100dvh`, `inline-size: 440px` | `20px` | `0` (`12px` mobile sheet) | `--bg-elevated` / `1px` inline-start `--border-strong` / `--elev-3` | `type-heading-md` | Focus returns cleanly to trigger (`W` key or button) |
| **Undo / Status Toast** | `min 44px`, `max-w: 380px` | `14px` / `10px` | `8px` | `--bg-elevated` / `1px --border-strong` / `--elev-2` | `type-caption` + `Z` `<kbd>` Undo CTA | `role="status"` (`aria-live="polite"`), pauses timer on hover |
| **Extension HUD Panel** | Auto (`max 100dvh - 32px`) | `14px` | `8px` | Isolated Shadow DOM `--bg-elevated` / `--elev-4` | `type-label` + `type-telemetry-sm` | `role="complementary"`, `aria-label="JobsAutopilot Helper"` |

### 8.2 Complete Interactive States Matrix (Zero Dead-End Screens)

Every screen and async boundary MUST handle all failure, empty, partial, and safety-cap states cleanly. No blank screens, no silent console errors, and no unrecoverable dead ends:

| State Category | Specific Scenario | Visual Treatment & Token | Exact Grade-8 User Copy | Primary Recovery CTA & Fallback |
| :--- | :--- | :--- | :--- | :--- |
| **Empty States** | First-time Truth Ledger (no CV uploaded) | Centered `560px` card, `Newsreader` title, crisp upload dropzone | *"Start with the facts you already earned. Upload your resume to build your verified Truth Ledger in under 4 minutes."* | **`[Upload Resume (PDF/DOCX)]`** · Fallback: `[Build Without a Resume]` |
| **Empty States** | Zero `A`/`B` matches in Aim Queue today | Calm archival card showing skipped summary count | *"No A or B matches passed your filters today. We protected your time by skipping 34 lower-fit or high-risk listings."* | **`[Review Skipped Jobs (W)]`** · `[Paste a Job URL]` · `[Adjust Preferences]` |
| **Empty States** | Empty Tracker Kanban | Subtle hairline outline columns with sample ghost column guide | *"Your application ledger is ready. Approve a role in your Aim Queue and we'll log every tailored CV you send automatically."* | **`[Go to Aim Queue]`** · `[Log an External Application]` |
| **Onboarding Parse** | Complex 2-column / scanned PDF (`docling` escalation) | Indeterminate hairline progress bar + plain-language step indicator | *"Your PDF uses a complex layout. Switching to our deep document reader so we don't miss dates or metrics (~8 seconds)."* | Auto-completes into Fact Deck; timeout (`>30s`) falls back to **`[Paste Plain Text]`** |
| **Onboarding Parse** | Corrupted / password-protected PDF | Crimson inline alert inside dropzone (`aria-live="assertive"`) | *"We couldn't read this file because it's password-protected or damaged. Remove the password or paste your resume text instead."* | **`[Paste Resume Text]`** · **`[Try Another File]`** |
| **SSE Streaming** | Live Tailoring Theater mid-stream network drop | Amber hairline banner pinned above Stage list; preserves completed stages | *"Connection paused during Step 3 (Fact Check). Reconnecting automatically — your draft is saved."* | Exponential auto-reconnect (`1s→2s→4s`) via last `event-id` + manual **`[Retry Stream]`** |
| **SSE Streaming** | Honest Reviewer Self-Correction caught drift | Stage 3 pulses Amber, logs exact caught discrepancy, auto-repairs to Emerald | *"Reviewer caught an unsupported metric ('45%' vs your confirmed '40%' in F-019) — correcting to match your Truth Ledger."* | Automatic 1-shot repair; if second check fails, drops offending bullet and shows **`[Answer Gap Question]`** |
| **Extension HITL** | Partial Autofill (`8 of 11` fields mapped) | Emerald check on 8 fields; neutral dashed outline on 3 unmapped fields | *"Filled 8 standard fields and attached your CV. 3 custom fields need your input — click each item below to jump straight to it."* | Clicking each checklist item smoothly scrolls (`scroll-margin-block: 88px`) + provides 1-tap Copy Chips |
| **Extension HITL** | CAPTCHA / Bot Challenge detected | **Hard Stop** — Crimson HUD banner (`aria-live="assertive"`), all autofill halts immediately | *"The employer's site is showing a human verification check. Complete it directly on the page — JobsAutopilot never bypasses security checks."* | **`[Resume Helper After Check]`** (user-triggered only after solving CAPTCHA themselves) |
| **Extension HITL** | Account / Login Wall (e.g., Workday portal) | Cobalt informational card in HUD | *"Workday requires you to sign in or create an employer account first. Once you reach the application form, click Fill Form below."* | **`[Fill Form Once Signed In]`** · Zero automated account creation |
| **Extension HITL** | Singpass / MyCareersFuture (`T0` Portal) | Neutral Archival Copy Kit mode; zero DOM injection attempted | *"Singpass portals require your direct sign-in. Use the 1-tap Copy Kit below to complete your application in about 90 seconds."* | 1-tap Copy Chips + **`[Open MyCareersFuture ↗]`** + **`[Mark Applied]`** |
| **Extension HITL** | ATS DOM Drift / Remote Kill Switch Active | Amber graceful fallback card (`T1 → T2 → T0`) | *"Greenhouse updated this form layout today, so automatic fill is paused to protect your submission. Your Tailored CV and Copy Kit are ready below."* | Instant zero-friction **`T0 Copy Kit`** inside HUD + silent telemetry alert to ops |
| **Offline / Low-BW** | Network offline while editing Ledger or Studio | Subtle sticky top subtle-amber strip; IndexedDB auto-saves draft locally | *"You're offline. Edits are saved safely on this device and will sync automatically when you're back online."* | Local draft persistence + **`[Sync Now]`** once `navigator.onLine` restores |
| **Safety Caps** | Daily (`15/day`) or Per-Company (`3/wk`) cap reached | Calm informational modal (no panic red) | *"You've applied to 3 roles at Stripe this week (your quality safety limit). Applying to more roles at one company often triggers spam filters."* | **`[Review Queue Tomorrow]`** · `[Adjust Safety Caps in Settings]` |
| **Billing Quota** | Free Aim (`3 tailored CVs/mo`) limit reached | Transparent flat-pricing card (zero dark patterns, zero countdown timers) | *"You've used all 3 free tailored resumes this month. Upgrade to a 30-Day Sprint Pass ($39 one-time, zero auto-renew) for up to 120 tailored resumes."* | **`[Get 30-Day Sprint Pass ($39 · One-Time)]`** · `[Continue Using Free Tools]` |
| **Error Recovery** | `401` Extension JWT expired / `5xx` API Error | Crisp inline error banner with monospace Request ID (`req_9a82f1`) | *"Your helper session expired for security (15-minute token). Reconnect in one click — your form inputs are preserved."* / *"Something went wrong on our side (`req_9a82f1`)."* | **`[Reconnect Extension]`** / **`[Retry]`** + **`[Copy Error ID]`** |

---

## 9. Motion Choreography Spec (Framer Motion Physics & CSS Curves)

Motion in JobsAutopilot follows **aviation instrument physics**: fast initiation, decisive settling, zero rubbery overshoot, and strict respect for cognitive calm and `prefers-reduced-motion`.

### 9.1 Named Motion Presets & Duration Budgets

| Preset Name | Engine / Curve | Duration / Physics | Assigned Interactions |
| :--- | :--- | :--- | :--- |
| **`snap`** | Framer Spring (`stiffness: 520, damping: 38, mass: 0.8`) | `~140ms` settle | Active Queue rail highlight (`layoutId`), segmented Country Switcher pill, tab underline |
| **`drawer`** | CSS `--ease-instrument` (`cubic-bezier(0.22, 1, 0.36, 1)`) | `220ms` enter / `160ms` exit | "Why We Skipped" drawer, Insider Connections sheet, Extension HUD dock expand |
| **`magnetic`** | Framer Spring (`stiffness: 420, damping: 32, mass: 0.7`) | `~180ms` | 3-way Truth Ledger provenance link highlight (`JD Pill ↔ Bullet ↔ Fact F-042`) |
| **`cardSwipe`** | Framer Spring (`stiffness: 340, damping: 30, mass: 0.9`) | Drag `±110px` or `vel > 500px/s` | Mobile Commute Triage Deck swipe-out & spring-back; Onboarding Fact Verification Deck |
| **`theaterPulse`** | CSS `ease-in-out` subtle opacity (`0.45 ↔ 1.0`) | `1400ms` loop (stops on complete) | Active step indicator inside 5-Stage SSE Live Tailoring Theater only |
| **`microFade`** | CSS `ease-out` | `120ms` | Popovers, tooltips, inline New Claim Guardrail reveal, Undo toast |

### 9.2 Copy-Paste `packages/ui/src/motion.ts`

```ts
// packages/ui/src/motion.ts
import type { Transition, Variants } from 'framer-motion';

export const MOTION_TRANSITIONS = {
  snap: {
    type: 'spring',
    stiffness: 520,
    damping: 38,
    mass: 0.8,
  } satisfies Transition,

  magnetic: {
    type: 'spring',
    stiffness: 420,
    damping: 32,
    mass: 0.7,
  } satisfies Transition,

  cardSwipe: {
    type: 'spring',
    stiffness: 340,
    damping: 30,
    mass: 0.9,
  } satisfies Transition,

  drawerEnter: {
    duration: 0.22,
    ease: [0.22, 1, 0.36, 1],
  } satisfies Transition,

  drawerExit: {
    duration: 0.16,
    ease: [0.4, 0, 1, 1],
  } satisfies Transition,

  microFade: {
    duration: 0.12,
    ease: 'easeOut',
  } satisfies Transition,
} as const;

export const SWIPE_THRESHOLD_PX = 110;
export const SWIPE_VELOCITY_THRESHOLD = 500;

export const guardrailRevealVariants: Variants = {
  hidden: { opacity: 0, height: 0, marginTop: 0 },
  visible: {
    opacity: 1,
    height: 'auto',
    marginTop: 8,
    transition: MOTION_TRANSITIONS.drawerEnter,
  },
  exit: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    transition: MOTION_TRANSITIONS.drawerExit,
  },
};
```

### 9.3 Strict `prefers-reduced-motion` Fallback Contract

1. **React Root Wrapper:** Wrap both `apps/web/src/app/layout.tsx` and the Extension Shadow DOM root in `<MotionConfig reducedMotion="user">` so Framer Motion automatically disables spatial transforms while preserving instant opacity state clarity.
2. **Global CSS Override (included in `tokens.css` & Extension Shadow CSS):**

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 120ms !important;
    scroll-behavior: auto !important;
  }

  /* Replace sliding/swiping exits with calm 120ms opacity crossfade */
  [data-motion-slide],
  [data-motion-swipe] {
    transform: none !important;
  }
}
```

---

## 10. WCAG 2.2 AA Accessibility Engineering & Day-1 Arabic RTL Specification

Accessibility and global bidirectional layouts are **Day-1 architectural invariants**, never post-launch retrofits.

### 10.1 WCAG 2.2 AA Engineering Enforcement Checklist

| WCAG 2.2 Criterion | Requirement | JobsAutopilot Implementation Standard |
| :--- | :--- | :--- |
| **1.4.3 / 1.4.11 Contrast** | `≥ 4.5:1` text, `≥ 3.0:1` UI components & rings | Mathematically verified in §3.1–3.2 (`5.04:1` to `17.80:1` text; `3.19:1` to `8.58:1` Amber draft rings). |
| **1.4.1 Use of Color** | Color is never the sole cue | Every semantic state pairs hue + distinct icon/shape + text (`● A`, `◐ B`, `✓ Verified`, `⚠ Review AI Draft`, `⊘ Blocked`, dashed vs. solid ring). |
| **2.1.4 Character Key Shortcuts** | Single-key shortcuts (`J/K/A/S/B/W/Space`) must be turn-offable or remappable | Automatically suppressed whenever focus is inside `<input>`, `<textarea>`, `<select>`, or `contenteditable`; **plus** explicit Settings → Accessibility toggle: **"Disable single-key shortcuts"** (`ja_single_key_shortcuts=false`), keeping `Cmd+K` and `Cmd+.` safely modifier-gated. |
| **2.4.11 / 2.4.13 Focus Not Obscured & Appearance** | Focused element must remain visible beneath sticky headers with high-contrast indicator | Global `scroll-margin-block: 88px` on every focusable control and Extension HUD scroll target; `2px solid var(--focus-ring)` with `2px` canvas offset via `:focus-visible`. Skip-to-main link (`<a href="#main-content" class="sr-only focus:not-sr-only">`) at top of every page. |
| **2.5.1 / 2.5.7 Pointer Gestures & Dragging Movements** | Every swipe or drag must have single-pointer button/keyboard parity | Mobile Commute Swipe Deck renders mandatory `48×48px` **`[Skip]` `[Inspect]` `[Approve]`** buttons; Kanban Tracker (`dnd-kit`) includes keyboard Space/Arrow reordering AND a crisp `[Move to Stage ▾]` menu on every card. |
| **2.5.8 Target Size (Minimum)** | Minimum `24×24px` interactive targets (AA) | Exceeded across all surfaces: **`48×48px`** minimum on mobile/touch (`@media (pointer: coarse)`), **`44×44px`** in desktop `Calm`, **`28×28px`** minimum (`≥ 4px` gap) in desktop `Command`. |
| **4.1.3 Status Messages (ARIA Live)** | Dynamic updates announced without stealing focus | `aria-live="polite"` for Live Tailoring Theater stages, filter count changes, and Undo toasts; `aria-live="assertive"` strictly for CAPTCHA hard stops, New Claim export blocks, and `401` session expiration. |
| **Automated CI A11y Gate** | Zero critical/serious violations per PR | `jest-axe` on all `packages/ui` primitives + Playwright `@axe-core/playwright` audit across all 12 core routes (Light, Dark, and `dir="rtl"`) in CI. |

### 10.2 Day-1 Arabic RTL & 100% CSS Logical Properties Specification (`ar` / `gulf_mena`)

JobsAutopilot supports Arabic RTL (`<html lang="ar" dir="rtl">`) and bilingual Gulf resumes from commit one via strict logical CSS discipline:

#### A. Mandatory CSS Logical Properties Mapping (Zero Physical `left` / `right`)

| Banned Physical Property | Mandatory Logical Replacement | Tailwind CSS v4 Utility Class |
| :--- | :--- | :--- |
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | `ms-*` / `me-*` |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` | `ps-*` / `pe-*` |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | `start-*` / `end-*` |
| `border-left` / `border-right` | `border-inline-start` / `border-inline-end` | `border-s-*` / `border-e-*` |
| `text-align: left` / `right` | `text-align: start` / `end` | `text-start` / `text-end` |
| `border-top-left-radius` | `border-start-start-radius` | `rounded-ss-*` / `rounded-se-*` |
| `float: left` / `right` | `float: inline-start` / `inline-end` | `float-start` / `float-end` |

#### B. Automated CI Stylelint Ban on Physical Directional Properties

Add directly to `.stylelintrc.cjs` so any PR introducing physical `left`/`right` spacing or positioning fails lint automatically:

```js
// .stylelintrc.cjs
module.exports = {
  plugins: ['stylelint-use-logical-spec'],
  rules: {
    'liberty/use-logical-spec': [
      'always',
      {
        except: ['top', 'bottom', 'height', 'width'],
      },
    ],
  },
};
```

*(For Tailwind TSX files, pair with an ESLint regex rule banning `\b(ml|mr|pl|pr|left|right|text-left|text-right|border-l|border-r|rounded-l|rounded-r)-` outside explicit `<bdi dir="ltr">` overrides.)*

#### C. Bidirectional Text Isolation (`<bdi dir="ltr">`)

Whenever LTR telemetry, technical identifiers, phone numbers, or currency codes appear inside RTL Arabic prose, **always** wrap them in `<bdi dir="ltr">` so the Unicode Bidirectional Algorithm never scrambles punctuation or minus signs:

```tsx
// Correct RTL-safe telemetry rendering
<p className="text-start">
  الراتب المتوقع:{' '}
  <bdi dir="ltr" className="font-telemetry">AED 28,000 / mo</bdi> ·
  المرجع الموثّق:{' '}
  <bdi dir="ltr" className="font-telemetry">F-042</bdi> ·
  بريد التتبّع:{' '}
  <bdi dir="ltr" className="font-telemetry">u_8k2p@track.jobsautopilot.co</bdi>
</p>
```

Mandatory `<bdi dir="ltr">` list: Fact IDs (`F-042`), phone numbers (`+971 50 123 4567`), emails, URLs, currency/FX deltas (`+S$1,375/mo`), dates (`04/2026`), ATS parse scores (`98.6%`), and English technical skill names (`PostgreSQL`, `Kubernetes`, `Typst`).

#### D. Arabic Typography & Directional Icon Mirroring Policy

- **Typography:** Load `IBM Plex Sans Arabic` on `[dir="rtl"]` / `:lang(ar)`. Enforce `letter-spacing: 0px !important` (letter-spacing shatters cursive Arabic letter joining) and `line-height: 1.72`. Never apply `uppercase` transforms.
- **Icon Mirroring Policy:**
  - **MUST Mirror** (`[dir="rtl"] .icon-directional { transform: scaleX(-1); }`): Back/forward arrows (`←`/`→`), chevrons (`‹`/`›`), sidebar collapse icon, reply/forward mail icon, external-link arrow (`↗`), list indent/outdent, progress chevron steps.
  - **NEVER Mirror** (universal non-directional glyphs): Checkmark (`✓`), cross (`✕`), search magnifying glass, clock/timer, shield, lock, warning triangle (`⚠`), play button, company logos, and Fit Grade letters (`A`–`F`).

#### E. Gulf Opt-In Protected Attributes UX Guardrail (`gulf_mena` Pack)

While regional Gulf CVs sometimes include nationality, visa residency status, photo, or date of birth, JobsAutopilot enforces strict anti-discrimination and privacy-by-default engineering:
1. All protected-attribute fields are **OFF by default** across all 8 country packs, including `gulf_mena`.
2. In Resume Studio when `gulf_mena` is selected, a collapsed accordion labeled **`Optional Regional Fields (Opt-In Only)`** appears below core sections with explicit Grade-8 notice: *"Some employers in the Gulf request nationality or visa status. These fields are hidden by default and are never used to calculate your Fit Score. Enable only what you choose to include on this specific CV."*
3. Switching away from `gulf_mena` to `us`, `uk`, or `au` immediately auto-strips all enabled optional protected fields and displays an Emerald Compliance Linter pill: **`✓ Protected fields automatically removed for US Letter compliance`**.

---

## 11. Frontend Agent Build Verification Checklist (Definition of Done)

Before marking any UI or Extension PR ready for merge, every coding agent MUST verify all 8 checks:
1. **Token Purity:** Zero hardcoded hex values in components; all surfaces/inks/signals reference CSS variables from `tokens.css` in both `Archival Vellum` (Light) and `Cockpit Obsidian` (Dark).
2. **Dual Density Check:** Component verified visually in both `data-density="calm"` and `data-density="command"` with zero clipping or CLS shift.
3. **Anti-Slop Audit:** Zero purple gradients, zero confetti, zero sparkle icons on non-AI controls, zero banned hype copy (`"Guaranteed"`, `"Beat the ATS"`, `"Auto-apply"`).
4. **Provenance & Safety Invariants:** Tailored export locked when unverified edits exist; Extension codebase grep confirms **zero `.click()` calls on Submit buttons** and active CSS-honeypot visibility filter.
5. **Shadow DOM Isolation:** Extension HUD mounts via `apps/extension/ui/mount-isolated-hud.ts` (`:host { all: initial; }`, `adoptedStyleSheets`, Tailwind v4 `@property` hoisting) and renders cleanly on Greenhouse, Lever, Ashby, and Workday without CSS corruption.
6. **Motion Hygiene:** All animations use `packages/ui/src/motion.ts` presets and degrade cleanly under `prefers-reduced-motion: reduce`.
7. **WCAG 2.2 AA Audit:** `axe-core` reports zero critical/serious issues; keyboard navigation, `:focus-visible`, `scroll-margin-block: 88px`, `48×48px` mobile parity buttons, and single-key shortcut disable toggle verified.
8. **RTL Logical Integrity:** `.stylelintrc.cjs` passes with zero physical `left`/`right` violations; `<bdi dir="ltr">` wraps all numbers/Fact IDs/emails; `dir="rtl"` snapshot verified in `IBM Plex Sans Arabic`.
