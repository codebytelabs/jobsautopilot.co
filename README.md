# JobsAutopilot.co

**One Base CV. You always click Submit.**

Fact-locked AI CV Studio and global job-prep workspace — upload once, keep 100% of your real history, export 5 verified themes across 8 regional formats, and never invent skills or metrics.

<p align="center">
  <a href="https://jobsautopilot-iota.vercel.app">
    <img src="apps/web/public/media/brag-preview.gif" alt="JobsAutopilot 22-second product overview — fact-locked tailoring, honest match scores, and human-confirmed submissions" width="720" />
  </a>
</p>

<p align="center">
  <a href="https://jobsautopilot-iota.vercel.app"><strong>Try Closed Beta</strong></a> ·
  <a href="apps/web/public/media/brag.mp4"><strong>Watch Full HD Film (MP4)</strong></a> ·
  <a href="https://jobsautopilot-iota.vercel.app/pricing">Pricing</a>
</p>

---

## Why JobsAutopilot?

Most AI resume tools fabricate skills you don't have and blast employers with automated applications. JobsAutopilot takes the opposite approach:

- **Zero Fake Skills (Fact-Locked):** Every tailored bullet stays grounded in your real Base CV. Missing JD keywords trigger an explicit written **Attestation Required** gate — never auto-added.
- **Honest Match & ATS Scores:** Canonical ATS score computed consistently across Studio, X-Ray, Jobs Portal, Autopilot, and Applications. Missing core requirements lower scores honestly (`0` matched → `0/100`).
- **One Work-Auth Source of Truth:** Per-country attestations in your Answer Vault drive both screening Q&A and eligibility gates — never contradicts itself across views.
- **Local-First Parsing:** DOCX, RTF, and TXT extraction runs in your browser with zero model training on candidate CVs.
- **5 Verified Themes × 8 Regional Formats:** Export crisp PDF, DOCX, and cover letters tailored for US Letter, Europe A4, UK, GCC, APAC, and more across 249 countries.
- **Human-Confirmed Guided Apply Kit:** Copy your tailored packet + Answer Vault and open the official employer posting — **you always review and click Submit**. Zero unattended auto-submit.
- **Fair Free Pilot & Zero Auto-Renew:** 3 free combined PDF/DOCX exports (per browser), 2 saved Role Profiles, and 1 active prep loop. Print, preview, and copy stay free.

## Current Stage

**Closed Beta (`guided_pilot`):** Live at [jobsautopilot.co](https://jobsautopilot.co). Invite-only free explorer mode with Guided Apply Kit, local workspace persistence, and zero live charges. Public launch will add cloud accounts/multi-device sync and open billing.

## Verified Fact-Lock Eval

The deterministic 4-lock fact verifier ([`verifier.py`](services/engine/app/tailoring/verifier.py)) is tested against a 160-case adversarial dataset ([`150_fabrication_adversarial.jsonl`](evals/datasets/150_fabrication_adversarial.jsonl): 120 adversarial, 40 valid rephrasings) via [`eval_cli.py`](services/engine/app/tailoring/eval_cli.py) and TypeScript parity test [`fact-verifier.test.ts`](packages/core/__tests__/fact-verifier.test.ts).

```bash
.venv/bin/python services/engine/app/tailoring/eval_cli.py
# TOTAL=160 ADVERSARIAL=120 VALID=40 FABRICATION_RATE=0.0000 VALID_PASS_RATE=1.0000
```

## Repo Layout

```text
apps/
  web/         Next.js 15 App Router web app & marketing site
  extension/   Strict Ashby-only WXT browser extension (gated off in pilot)
packages/
  core/        Canonical CV schema, fact-lock tailoring, scoring, PDF/DOCX engines
  ui/          Design tokens, components, and flight_delta SVG brand mark
services/
  engine/            Python tailoring eval & backend engine
  rendercv-sandbox/  RenderCV sandbox compiler
```

## Quick Commands

```bash
pnpm install
pnpm check:invariants
pnpm check:banned-deps
pnpm --filter @ja/core test
pnpm --filter @ja/web test
pnpm --filter @ja/web build
```
