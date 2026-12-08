# JobsAutopilot v6 — CV Craft, Gold-Standard Templates & Studio Naming Burst Spec (`CV-01`..`CV-08`)

> **Status:** Spec Ready for PMO Burst Execution  
> **Depends on:** `08-MARKET-READY-V5-BURST-SPEC.md` (shipped `7eb8632`)  
> **Non-Negotiable Quality Bar:** Every exported CV (`.pdf`, `.docx`, `.tex`, Print HTML, `.md`, and live `PaperCvSheet` preview) MUST look recruiter-ready at Fortune 500 / FAANG / Wall Street / DACH / UK / APAC standards, pass 100% single-column ATS extraction, honor regional archetype policies uniformly, and match 1:1 visually between Studio preview and downloaded files.  
> **Ponytail Rule:** Zero unnecessary dependencies. Reuse `rendercv 2.8` (Typst engine already installed in `.venv` + `services/rendercv-sandbox`), upgrade existing `pdf-lib` + `docx` + `cv-compiler.ts` cleanly, and keep every source file `<= 240` raw lines (`300` hard cap) and every function `<= 40` lines.

---

## 1. Root-Cause Audit (Observed from Generated Sample CVs)

Generated Alex Rivera's sample CV across all 3 visual themes (`classic_engineering`, `modern_minimal`, `executive_international`) and 7 regional archetypes (`americas_letter`, `uk_commonwealth_a4`, `eu_dach_a4`, `mena_gcc_a4`, `apac_metrics_a4`, `oceania_a4`, `global_universal_a4`) in `.pdf`, `.docx`, `.tex`, `.html`, and `.md`, then inspected rendered PNGs (`qlmanage`) and structural metrics (`pdfplumber`, `python-docx`):

| # | Severity | Component / File | Verified Defect |
|---|---|---|---|
| **D1** | **CRITICAL** | `apps/web/src/lib/cv/build-docx-payload.ts:116-117` | Hardcodes `candidate@jobsautopilot.co` and `+1 (000) 000-0000` into EVERY exported PDF and DOCX instead of real candidate contact data. |
| **D2** | **CRITICAL** | `packages/core/src/tailoring/restitcher.ts:59-62` | Injects robotic AI text `"Tailored for Stripe (Senior Backend Engineer): ... Verified strengths: ..."` directly into the resume Summary. Instant recruiter rejection. |
| **D3** | **CRITICAL** | `packages/country-packs/templates/docx/*.json` vs `build-docx-payload.ts:99` | Section key mismatch (`"employment"` in pack JSON vs `"experience"` in payload) causes **Education to jump ABOVE Experience** on experienced-hire DOCX files. |
| **D4** | **CRITICAL** | `packages/core/src/docx/generator.ts` & `styles.ts` | Zero page margins set (defaults to Word `1.0in` all around), zero section bottom rules, Name and all Section Headings share identical `16pt bold` `Heading 1`, dates stack vertically on line 3 instead of right-aligned tab stops, `global_universal_a4` wrongly maps to `'us'` (US Letter `8.5x11in` instead of A4). |
| **D5** | **HIGH** | `packages/core/src/server/pdf.ts` | `classic_engineering` and `executive_international` emit byte-for-byte identical `3588B` PDFs; `sanitizeWinAnsi` destroys real bullets (`•` -> `-`), em-dashes (`—` -> `--`), and middle dots (`·` -> `|`); zero italic font embedded; zero hanging indent on wrapped bullets; zero clickable URI links; `trySandboxRender` sends `{ payload, options }` instead of RenderCV YAML `{ source, paper }`. |
| **D6** | **HIGH** | `packages/core/src/tailoring/cv-compiler.ts` | `compileLatexCv` ignores our existing `jakes-engineering-ats.tex` template and emits raw numbered `\section{Experience}` with no rules or right-aligned dates; `compilePrintHtmlCv` fails to HTML-escape user strings and lacks theme differentiation or `break-inside: avoid`. |
| **D7** | **HIGH** | `build-docx-payload.ts` + `pdf.ts` + `PaperCvSheet` | Regional policies violated: `americas_letter` ignores `showSummary: false`; `eu_dach_a4` ignores `skillsPosition: 'bottom'` in PDF; `oceania_a4` ignores `showReferees: true`; flat 18-skill pipe soup instead of grouped categories (`Languages:`, `Infrastructure:`, `Platforms:`); `PaperCvSheet` preview diverges visually from PDF/DOCX (`executive_international` uses sans-serif in preview vs serif in PDF). |
| **D8** | **MEDIUM** | Workspace Naming (`9` UI files + `2` tests) | `"3-Pane Studio"` exposes raw layout jargon across sidebar, navbar, footer, hero CTA, command palette, and heading. Must rename cleanly to **`Studio`** (and `"Tailoring Studio"` where marketing context needs a noun modifier). |

---

## 2. Target Gold-Standard Template System (5 Templates × 8 Regional Archetypes)

Every template enforces **strict single-column ATS safety** (zero layout tables, zero text boxes, zero skill bars, contact strictly in body, text-selectable Unicode/WinAnsi output) and maps 1:1 across **RenderCV 2.8 (Typst PDF)**, **upgraded `pdf-lib` fallback PDF**, **upgraded `.docx`**, **LaTeX `.tex`**, **Print HTML**, and **`PaperCvSheet` Studio preview**:

| Template ID (`CvVisualTheme`) | UI Label | Benchmark Inspiration | RenderCV 2.8 Theme | Typography & Scale | Header & Rules | Best For |
|---|---|---|---|---|---|---|
| `classic_engineering` | **Jake's Classic** | Jake's Resume / `sb2nov` | `sb2nov` | Serif (`Charter` / `Times` / `Newsreader`), Name `22pt`, Section `10.5pt` small-caps/bold, Body `10pt`, Line `1.15`, Margins `0.55in` | Centered Name + contact row w/ clickable links; full-width `0.75pt` black rule under each heading; Bold Role / Italic Company + flush-right Italic Location & Dates | SWE, Infra, AI/ML, Quant, STEM (US/Global) |
| `engineering_ats` | **Tech Dense ATS** | `r/EngineeringResumes` | `engineeringresumes` | Crisp Serif/Charter `10pt`, Name `20pt`, Section `10.5pt`, Margins `0.55in` | Centered Name + pipe-separated contact; single-line **Role**, Company – Location + flush-right Date; solid `•` bullets w/ `0.18in` hanging indent | High-density 1-page technical & startup roles |
| `harvard_finance` | **Harvard / Finance** | Harvard OCS / Wall Street Oasis | `harvard` | Classic Serif (`Times` / `Garamond` / `Newsreader`), Name `21pt`, Body `10pt`, Margins `0.6in` | Centered Name; **centered section titles flanked by hairline rules (`── Experience ──`)**; **Company** bold-first + Role regular + flush-right Dates | Finance, IB/PE, Consulting, Legal, MBA |
| `modern_minimal` | **Modern Minimal** | Linear / Stripe Product | `ink` | Sans-Serif (`Source Sans 3` / `Inter` / `Helvetica`), Name `21pt`, Body `9.8pt`, Line `1.2`, Margins `0.65in` | Left-aligned Name + subtle `2pt` Cobalt/Ink accent rule; crisp slate metadata; clean categorized skill rows | Product, Design, Growth, GTM, Modern SaaS |
| `executive_international` | **Executive Global** | RenderCV `classic` (EU/UK/GCC/APAC) | `classic` | Sans (`Source Sans 3` / `Helvetica`) + Deep Navy `#1B365D` subtle accent, Name `22pt`, Body `10pt`, Margins `0.65in` | Left-aligned Navy Name + clean contact bar; **partial-line Navy section rules**; optional compliance strip (Work Rights / Notice / CEFR) & optional right-aligned photo slot **only** when `allowPhoto && showPhotoPlaceholder` | VP/Director/Principal, UK, DACH, Nordics, SG/APAC, GCC, AU/NZ |

> Backward compatibility: Keep existing union values (`classic_engineering`, `modern_minimal`, `executive_international`) valid and extend `CvVisualThemeSchema` with `engineering_ats` and `harvard_finance`.

---

## 3. Workspace Naming Cleanup Specification (`CV-01`)

Replace all user-facing `"3-Pane Studio"` strings cleanly:

| Surface | File | Current Label | New Label |
|---|---|---|---|
| Sidebar primary slot 1 | `apps/web/src/components/shell/app-sidebar.tsx` | `3-Pane Studio` | `Studio` |
| Command Palette (`⌘K`) | `apps/web/src/components/shell/command-palette.tsx` | `3-Pane Studio` | `Studio` (keep keywords `['studio', 'tailor', 'diff', 'cv']`) |
| Studio page `<h1>` | `apps/web/src/components/workspace-studio/three-pane-studio.tsx` | `3-Pane Studio` | `Studio` |
| Career hub card | `apps/web/src/app/(app)/career/page.tsx` | `3-Pane Studio` | `Studio` |
| Marketing navbar | `apps/web/src/components/marketing/marketing-navbar.tsx` | `3-Pane Studio` | `Studio` |
| Marketing footer | `apps/web/src/components/marketing/marketing-footer.tsx` | `3-Pane Studio` | `Studio` |
| Hero primary CTA | `apps/web/src/components/marketing/hero-cv-upload.ts` | `Launch 3-Pane Studio` | `Open Studio` |
| Marketing bento badge | `apps/web/src/components/marketing/bento-capabilities.tsx` | `3-Pane Studio` | `Tailoring Studio` |
| Onboarding telemetry CTA | `apps/web/src/components/onboarding-v2/processing-telemetry.tsx` | `Open 3-Pane Studio` | `Open Studio` |
| Tests | `navigation-theme.test.tsx`, `three-pane-studio.test.tsx` | `/3-Pane Studio/i` | Exact `'Studio'` / `Open Studio` assertions |

---

## 4. Burst Execution DAG & Wave Plan (`C0 -> C1 -> C2 -> C3`)

```mermaid
flowchart TD
  C0["Wave C0 (Foundation — 2 parallel agents)<br/>CV-01: Studio Naming Cleanup<br/>CV-02: Canonical CV Model, Clean Restitcher & Skill Categorizer"]
  C1["Wave C1 (Renderers — 4 parallel agents)<br/>CV-03: RenderCV 2.8 YAML Compiler & Sandbox Bridge<br/>CV-04: Upgraded pdf-lib Fallback (5 Themes, Hanging Bullets, URIs)<br/>CV-05: Publication-Grade DOCX Engine (Tab Stops, Rules, Margins)<br/>CV-06: Real Jake's LaTeX + Escaped Print HTML + Markdown"]
  C2["Wave C2 (Studio Preview — 1 agent)<br/>CV-07: 1:1 WYSIWYG PaperCvSheet + 5-Theme Picker + Contact Editor"]
  C3["Wave C3 (Visual & Release Gate — 1 agent)<br/>CV-08: Automated PDF/DOCX Visual Render Audit, E2E Tests & Chromium QA"]

  C0 --> C1
  C1 --> C2
  C2 --> C3
```

---

## 5. Detailed Ticket Specifications

### Wave `C0` — Naming Cleanup & Canonical CV Content Model

#### `CV-01` — Rename `"3-Pane Studio"` to `"Studio"` Across App, Marketing & Tests
- **Owner:** Burst Agent A (`naming-cleanup`)
- **Owned Files:**
  - `apps/web/src/components/shell/app-sidebar.tsx`
  - `apps/web/src/components/shell/command-palette.tsx`
  - `apps/web/src/components/workspace-studio/three-pane-studio.tsx`
  - `apps/web/src/app/(app)/career/page.tsx`
  - `apps/web/src/components/marketing/{marketing-navbar.tsx,marketing-footer.tsx,hero-cv-upload.ts,bento-capabilities.tsx}`
  - `apps/web/src/components/onboarding-v2/processing-telemetry.tsx`
  - `apps/web/__tests__/brand-uiux-v4/navigation-theme.test.tsx`
  - `apps/web/__tests__/global-studio-v3/three-pane-studio.test.tsx`
- **Deliverables:**
  1. Replace every user-facing `"3-Pane Studio"` / `"Launch 3-Pane Studio"` / `"Open 3-Pane Studio"` per Section 3.
  2. Keep `/studio` route and internal component filenames intact (zero dead routes or broken imports).
- **Acceptance Gate:** `rg "3-Pane Studio" apps/web/src` returns `0` matches; updated Vitest tests pass.

#### `CV-02` — Real Candidate Contact Fields, Natural Restitcher Summary, Skill Categorizer & Unified Document IR
- **Owner:** Burst Agent B (`cv-ir-core`)
- **Owned Files:**
  - `packages/core/src/types/{autopilot.ts,studio-v3.ts}`
  - `packages/core/src/tailoring/{restitcher.ts,skill-categorizer.ts,cv-document.ts,index.ts}`
  - `apps/web/src/lib/autopilot/seed-profile.ts`
  - `apps/web/src/lib/cv/build-docx-payload.ts`
  - `packages/core/__tests__/cv-document.test.ts`
- **Deliverables:**
  1. Extend `CvVisualThemeSchema` with `'engineering_ats'` and `'harvard_finance'` (5 themes total).
  2. Add optional `email`, `phone`, `linkedinUrl`, `githubUrl`, `portfolioUrl` to `BaseCvProfileSchema` and populate realistic sample contact fields on `SEED_BASE_CV` (`alex.rivera@example.com`, `+1 (415) 555-0194`, `linkedin.com/in/alexrivera`, `github.com/alexrivera`). Remove hardcoded `candidate@jobsautopilot.co` and `+1 (000) 000-0000` completely from `build-docx-payload.ts`; omit missing fields gracefully!
  3. Fix `restitcher.ts` `buildSummary` & `buildHeadline`: strip `"Tailored for <company> (...):"` and `"Verified strengths: ..."` completely — synthesize crisp, human-sounding role summary grounded strictly in `baseCv.summary` + `loop.accentAngle` without leaking prompt metadata.
  4. Create `packages/core/src/tailoring/skill-categorizer.ts` (`<=100` lines): deterministically groups flat `string[]` skills into 2–4 crisp labeled categories (supports Tech/Engineering, Product/Design, Finance/Consulting, Healthcare/Ops fallback) so skills render as `Languages: Go, TypeScript, Python` instead of an 18-item pipe wall.
  5. Create `packages/core/src/tailoring/cv-document.ts` (`<=140` lines): single canonical `CanonicalCvDocument` IR consumed identically by PDF, DOCX, LaTeX, Print HTML, Markdown, and `PaperCvSheet`. Enforces:
     - `policy.showSummary` (`false` omits summary on `americas_letter`)
     - `policy.skillsPosition` (`top` vs `bottom`)
     - `policy.complianceStripFields` (never leaks `Compensation:` onto any CV!)
     - `policy.showReferees` (`true` emits `Referees: Available upon request` on `oceania_a4`)
     - `policy.paperSize` (`letter` vs `A4` — fix `global_universal_a4` to A4!)
     - Clean separation of `roleTitle`, `company`, `location`, `period` (never smashing `Role — Company` into one field!).
- **Acceptance Gate:** `pnpm --filter @ja/core test` passes; unit tests prove zero `candidate@jobsautopilot.co`, zero `Tailored for`, zero `Compensation:` leak, and exact archetype rule compliance across all 8 archetypes.

---

### Wave `C1` — 4 Parallel Publication-Grade Exporters

#### `CV-03` — RenderCV 2.8 YAML Compiler & Sandbox Protocol Alignment
- **Owner:** Burst Agent C (`rendercv-bridge`)
- **Owned Files:**
  - `packages/core/src/tailoring/rendercv-yaml.ts`
  - `services/rendercv-sandbox/app/{compiler.py,server.py}`
  - `packages/core/src/server/rendercv-client.ts`
  - `packages/core/__tests__/rendercv-yaml.test.ts`
- **Deliverables:**
  1. Write `compileRenderCvYaml(doc: CanonicalCvDocument): string` mapping our 5 `CvVisualTheme` IDs -> RenderCV 2.8 themes (`sb2nov`, `engineeringresumes`, `harvard`, `ink`, `classic`), exact `us-letter`/`a4` page size, `0.55in–0.65in` margins, `show_top_note: false`, `show_footer: false` on 1-page resumes, categorized `OneLineEntry` skills, clickable `social_networks`, and safe YAML escaping (zero Typst injection tokens).
  2. Fix `services/rendercv-sandbox/app/compiler.py` to match RenderCV 2.8 CLI flags (`--pdf-path`, `--dont-generate-markdown`, `--dont-generate-html`, `--dont-generate-png` — note v2.8 dropped `--YAMLLOCATION`, so pass `page.size` cleanly inside YAML!).
  3. Wire `tryRenderCvSandbox(yaml, paperSize)` cleanly in `packages/core/src/server/rendercv-client.ts` (supports `RENDERCV_SANDBOX_URL` HTTP sandbox AND optional `ENABLE_LOCAL_RENDERCV=true` local `.venv/bin/rendercv` execution for instant local Typst PDFs).
- **Acceptance Gate:** `pytest services/rendercv-sandbox/tests` passes AND compiling Alex Rivera via RenderCV 2.8 produces valid `1`-page US Letter & A4 PDFs with `0` errors across all 5 themes.

#### `CV-04` — Publication-Grade `pdf-lib` Fallback Engine (5 Distinct Themes, Hanging Bullets, Clickable Links)
- **Owner:** Burst Agent D (`pdf-engine`)
- **Owned Files:**
  - `packages/core/src/server/{pdf.ts,pdf-themes.ts,pdf-layout.ts}` (split cleanly so each file `<= 220` lines)
  - `packages/core/__tests__/pdf-generator.test.ts`
  - `apps/web/src/app/api/public/export-pdf/route.ts`
- **Deliverables:**
  1. Embed **4 font weights** per family (`Regular`, `Bold`, `Italic`, `BoldItalic`) — `TimesRoman*` for `classic_engineering`, `engineering_ats`, `harvard_finance`; `Helvetica*` for `modern_minimal`, `executive_international`.
  2. Fix `sanitizeWinAnsi` to **preserve** legal WinAnsi typography: `•` (`\u2022`), `–` (`\u2013`), `—` (`\u2014`), `·` (`\u00b7`) — never downgrade them to `-`, `--`, `|`!
  3. Implement **true hanging-indent bullets** (`•` drawn at `x = marginX + 8`, wrapped text lines at `x = marginX + 18` so line 2 never falls under the bullet).
  4. Implement **5 distinct visual layout renderers** in `pdf-themes.ts`:
     - `classic_engineering` (centered bold 21pt Name, 0.75pt full-width black rule, Role bold / Company italic + right-aligned Location & Date)
     - `engineering_ats` (tight 0.55in margins, compact single-line Role + Company + right-aligned Date)
     - `harvard_finance` (centered section title flanked by hairline rules `── EXPERIENCE ──`, Company bold-first)
     - `modern_minimal` (left-aligned sans Name + `2pt` Cobalt `#2563EB` accent bar, refined slate meta)
     - `executive_international` (left-aligned `#1B365D` Navy Name + partial-line Navy rules + optional compliance strip)
  5. Add PDF **URI link annotations** for email (`mailto:`), LinkedIn, GitHub, and Portfolio links.
  6. Keep `tryRenderCvSandbox` first, falling back seamlessly to upgraded `pdf-lib` when sandbox is absent.
- **Acceptance Gate:** `pdf-generator.test.ts` proves all 5 themes produce distinct non-identical PDF buffers, real `•` bullets (`0` ASCII `- ` bullets), embedded Italic fonts, `1`-page Letter fit for Alex Rivera, and valid A4 dimensions for A4 archetypes.

#### `CV-05` — Publication-Grade `.DOCX` Engine (Margins, Tab-Aligned Dates, Bottom Rules, Categorized Skills, Links)
- **Owner:** Burst Agent E (`docx-engine`)
- **Owned Files:**
  - `packages/core/src/docx/{generator.ts,styles.ts,theme-profiles.ts}`
  - `packages/country-packs/templates/docx/*.json` (`us.json`, `uk.json`, `de_dach.json`, `nl_eu.json`, `sg_apac.json`, `au.json`, `in.json`, `gulf_mena.json` — add `'experience'` alongside `'employment'` and set `global_universal_a4` pack cleanly)
  - `apps/web/src/app/api/public/export-docx/route.ts`
  - `packages/core/__tests__/docx-generator.test.ts`
- **Deliverables:**
  1. Fix `'employment'`/`'experience'` section ordering so **Experience ALWAYS precedes Education** for experienced hires (never flips Education above Experience!).
  2. Set proper page margins (`0.55in–0.65in` = `792–936 twips`) instead of Word's default `1.0in` (`1440 twips`).
  3. Separate typography hierarchy cleanly: Candidate Name (`20pt bold`), Section Headings (`10.5pt bold uppercase + <w:pBdr> bottom rule`), Entry Title (`10.5pt bold`), Company/Location (`9.5pt italic muted`), Body (`10pt`, `1.15` line spacing, `2pt` after bullets, `6pt` before sections).
  4. Use **Right-Aligned Tab Stops (`TabStopType.RIGHT`)** inside entry header paragraphs so Role/Company sits flush-left and Date sits flush-right on the SAME line (zero tables -> 100% ATS safe!).
  5. Proper hanging-indent bullets (`left: 360 twips`, `hanging: 180 twips`), bold category prefix runs on Skills (`Languages: ` bold + `Go, TypeScript` regular), `ExternalHyperlink` on email/LinkedIn/GitHub, and accept `theme: CvVisualTheme` so `.DOCX` matches all 5 visual themes!
  6. Honor `A4` page size for `global_universal_a4` (fix `ARCHETYPE_PACK` bug!).
- **Acceptance Gate:** `docx-generator.test.ts` + `python-docx` verification confirm exact margins (`<=0.7in`), exact A4 vs Letter dimensions, Experience before Education, tab-aligned dates, and `0` placeholder contacts.

#### `CV-06` — Real Jake's LaTeX (`.tex`), Escaped Print HTML & Clean Markdown
- **Owner:** Burst Agent F (`latex-html-compiler`)
- **Owned Files:**
  - `packages/core/src/tailoring/{cv-compiler.ts,latex-compiler.ts,print-html-compiler.ts}`
  - `packages/core/__tests__/cv-compiler.test.ts`
- **Deliverables:**
  1. Upgrade `compileLatexCv` to emit real publication-grade LaTeX modeled on `jakes-engineering-ats.tex` (`titlesec`, `\titlerule`, `\scshape`, `\resumeSubheading` tabular two-column flush-right dates, `\pdfgentounicode=1`, `hyperref` clickable links, categorized skills, theme-aware serif/sans preamble — zero bare numbered `1 Experience` sections!).
  2. Upgrade `compilePrintHtmlCv` with strict HTML entity escaping (`escapeHtml`), 5-theme CSS parity matching PDF/DOCX/PaperCvSheet, exact `@page` margins (`0.55in`–`0.65in`), `break-inside: avoid` on experience items, flush-right dates, hanging-indent bullets, and clickable contact links.
  3. Upgrade `compileMarkdownCv` to consume `CanonicalCvDocument` cleanly (categorized skills, clean contact links, proper archetype sections).
- **Acceptance Gate:** `cv-compiler.test.ts` passes, verifying HTML escaping (`<script>` neutralized), `\titlesec`/`\resumeSubheading`/`\pdfgentounicode=1` in `.tex`, and 5 distinct Print HTML theme styles.

---

### Wave `C2` — 1:1 WYSIWYG Studio Preview & Contact Controls

#### `CV-07` — 1:1 WYSIWYG `PaperCvSheet`, 5-Theme Selector & Contact/Links Editor
- **Owner:** Burst Agent G (`studio-preview-ui`)
- **Owned Files:**
  - `apps/web/src/components/cv-studio/{paper-cv-sheet.tsx,paper-sheet-styles.ts,cv-export-toolbar.tsx,answer-vault-panel.tsx}`
  - `apps/web/src/components/cv-studio/live-cv-studio-pane.tsx`
- **Deliverables:**
  1. Expand `THEME_PILLS` in `cv-export-toolbar.tsx` to all 5 curated templates (`Jake's Classic`, `Tech Dense ATS`, `Harvard / Finance`, `Modern Minimal`, `Executive Global`) and pass `theme` to BOTH `/api/public/export-pdf` AND `/api/public/export-docx`.
  2. Update `PaperCvSheet` to consume `CanonicalCvDocument` + `paper-sheet-styles.ts` so the live interactive sheet matches all 5 templates 1:1 (centered header + black rule for Jake's, flanked `── SECTION ──` rules for Harvard, Cobalt accent bar for Modern Minimal, `#1B365D` Navy partial-line for Executive Global), renders categorized skills, preserves inline click-to-edit + Fact-Lock amber warnings, removes noisy yellow `<mark>` highlight clutter from clean print preview (toggleable via `"Highlight JD Matches"` pill, OFF by default for authentic paper realism!), and displays a crisp dashed `Page 1 / Page 2` visual fold line when content exceeds 1 page.
  3. Expose editable Email & Phone fields cleanly in `AnswerVaultPanel` (synced to `baseCv`) so candidates can edit their real contact header in 2 seconds without ever seeing placeholder emails.
- **Acceptance Gate:** `three-pane-studio.test.tsx` and `market-ready-e2e.test.tsx` pass with `0` axe-core violations and `<= 240` lines per file.

---

### Wave `C3` — Automated Visual Render Audit & Release Gate

#### `CV-08` — Visual Render Regression Script, Full Test Suite & Live Chromium QA
- **Owner:** Burst Agent H (`cv-qa-gate`)
- **Owned Files:**
  - `infra/scripts/audit-cv-exports.mjs` (or `.ts` runnable check generating sample PDFs + DOCXs + HTMLs across all 5 themes & 8 archetypes and asserting page counts, margins, zero placeholder text, zero `Tailored for` leak, exact paper size, and Experience-before-Education ordering)
  - `apps/web/__tests__/cv-craft-v6/cv-exports-v6.test.ts`
  - `gates/cv-v6/{PLAN.md,GATES.md,cv-01.md..cv-08.md}`
  - `CLAUDE.md` (add `09-CV-CRAFT-AND-STUDIO-V6-BURST-SPEC.md`)
- **Deliverables:**
  1. Generate real sample `.pdf`, `.docx`, `.tex`, `.html`, and `.md` across all 5 themes & 8 archetypes, render PNG thumbnails via `qlmanage` (or RenderCV `--png-path`), and visually inspect every template before sign-off.
  2. Verify `0` matches of `"3-Pane Studio"` in `apps/web/src`, `INVARIANTS: PASS`, `BANNED_DEPS: 0`, `160`-case `eval_cli.py` (`FABRICATION_RATE=0.0000`), `pnpm turbo run typecheck lint test`, `pnpm --filter @ja/web build`, and live Chromium QA on `/studio`, `/`, `/jobs`, `/onboarding`.
  3. Run `graphify update .` and commit cleanly to `main`.

---

## 6. Verification Gates (`gates/cv-v6/GATES.md`)

| Gate | Requirement | Verification Command |
|---|---|---|
| `CV6-1` | Zero `"3-Pane Studio"` strings left in `apps/web/src` | `! rg "3-Pane Studio" apps/web/src` |
| `CV6-2` | Zero fake contacts (`candidate@jobsautopilot.co`, `000-0000`) & zero `"Tailored for"` / `"Compensation:"` leaks across all 5 themes × 8 archetypes | `node infra/scripts/audit-cv-exports.mjs` |
| `CV6-3` | All 5 PDF themes visually distinct, real `•` hanging bullets, italic fonts embedded, clickable links, exact Letter/A4 page sizes | `pnpm --filter @ja/core test` + `pdfplumber` audit |
| `CV6-4` | All DOCX exports use `0.55–0.65in` margins, Experience before Education, right-aligned tab-stop dates, section bottom rules, exact A4 for `global_universal_a4` | `python-docx` structural assertion + PNG inspection |
| `CV6-5` | RenderCV 2.8 Typst bridge compiles all 5 themes cleanly (`rc=0`, `1`-page Letter fit) | `.venv/bin/pytest services/rendercv-sandbox/tests -q` |
| `CV6-6` | File size (`<= 240` lines), logical CSS (`0` physical directional classes), `INVARIANTS: PASS`, `FABRICATION_RATE=0.0000`, `24/24` Turbo tasks, `next build` exit `0`, Chromium QA `0` errors | Full release gate script + live Chromium QA |
