# JobsAutopilot V13 — Beta Launch & Pre-Seed Funding Playbook

> **Purpose:** Executive operational runbook for launching the JobsAutopilot closed beta, validating end-to-end production flows in 15 minutes, submitting the MV3 Chrome Extension, hitting verifiable PMF gates, and assembling the pre-seed / accelerator data room.
> **Companion One-Pager:** See [`Docs/INVESTOR_ONE_PAGER.md`](./INVESTOR_ONE_PAGER.md) and the live public page at `/investors`.
> **Security Rule:** Never store personal PII, candidate emails, or real API keys in this document or in git. All secrets live exclusively in Vercel Project Environment Variables.

---

## 1. 15-Minute Founder Live Smoke Test (Incognito Protocol)

Run this exact sequence in a fresh **Chrome Incognito** window against production (`https://jobsautopilot-iota.vercel.app` or `https://jobsautopilot.co`) after every production deployment:

| Step | Minute | Route & Action | Expected Verification Output |
|---|---|---|---|
| **1. Landing & On-Device CV Upload** | 0:00–2:30 | Open `/`, drop a real `.docx` or `.pdf` resume (including >4 MB `.docx`) into the Hero uploader. | File parses cleanly with zero 413 payload error; parsed skills/experience render immediately in preview without login wall. |
| **2. 5-Theme PDF & Cover Letter Studio** | 2:30–5:30 | Enter `/studio`. Switch across the 5 CV themes (`Harvard Classic`, `Minimalist`, `Executive`, etc.) and regional layouts (US Letter vs EU/UK A4). Export **PDF**, **DOCX**, and **Cover Letter** tab. | Downloaded `.pdf` and `.docx` open cleanly with zero hallucinated facts; Cover Letter preview updates per target role; topbar free quota decrements `3/3 -> 2/3` cleanly with zero `401` console errors. |
| **3. Fresh Global Live Jobs Feed** | 5:30–7:30 | Navigate to `/jobs`. Filter across SWE, Data/Infra, Product/Finance, and EU/APAC/Remote roles. | `/api/public/jobs/live` returns fresh roles (`<= 45` days old; `<= 7d` roles surfaced first); zero ancient `16mo ago` ghost postings; direct ATS employer links open in new tab. |
| **4. Honest HITL Guided Apply Drawer** | 7:30–10:00 | Click **Guided Apply** on a live role (or open from the topbar **Guided Apply Mode** pill) at `1280×800`. Verify all 3 CTAs (**Copy Vault & Open Role**, **Download Tailored PDF**, **I Submitted — Log to Applied**) are immediately visible and unclipped. | Drawer stays pinned within `max-h-dvh` with scrollable body; Answer Vault + screening Q&A copy to clipboard and employer URL opens in a new tab (`noopener,noreferrer`); telemetry fires `guided_apply_opened` & `application_submitted` (`200 OK`); role logs to `/applications` only after explicit human click. |
| **5. New Role Loop Modal & Digest Preview** | 10:00–12:00 | Open **New Role Loop** modal at `1280×800` and verify top inputs (`Name`, `Role Titles`) are unclipped; visit `/settings`, preview digest via `GET /api/public/digest-preview`, then trigger **Send Test Digest to My Inbox**. | Modal overlay scrolls cleanly from the top (`items-start overflow-y-auto py-8`) with zero clipped header/inputs; `GET /api/public/digest-preview` returns live rendered digest preview; `POST /api/v1/notifications/test-email` returns `deliveryMode: "live"` (when `RESEND_API_KEY` is set). |
| **6. Public Readiness, Investors & Admin Gate** | 12:00–15:00 | Check `GET /api/public/status`, `/investors`, submit **Beta Feedback** (`POST /api/public/beta-feedback`), and open `/health` with and without `JA_DEV_PLATFORM_ROLE=platform_admin`. | `/api/public/status` returns live non-secret readiness summary (`200 OK`); `/investors` renders cleanly with linkable overview; unauthorized `/health` displays the restricted operator gate card linking to `/investors` and `/studio`; authorized `/health` displays live telemetry KPIs + **Copy Investor Snapshot JSON**. |

---

## 2. 5-Minute Vercel Production Go-Live Env Checklist

Configure the following environment variables in **Vercel → Project → Settings → Environment Variables** (`Production` + `Preview` as appropriate), then trigger a redeploy so build/runtime picks them up:

### Core Email, Cron & Billing Secrets

| Env Variable | Required For | Notes / Verification |
|---|---|---|
| `RESEND_API_KEY` | Live magic-link auth & daily job match digests | Obtain from Resend dashboard; enables `deliveryMode: "live"` in `POST /api/v1/notifications/test-email` and `GET /api/cron/daily-match-digest`. |
| `RESEND_FROM_EMAIL` | Verified sender identity | e.g. `JobsAutopilot <noreply@jobsautopilot.co>` after verifying SPF/DKIM/DMARC records in Resend. |
| `CRON_SECRET` | Vercel Cron authentication (`0 8 * * *`) | Generate 32-byte random hex (`openssl rand -hex 32`); `GET /api/cron/daily-match-digest` enforces `Authorization: Bearer <CRON_SECRET>`. |
| `STRIPE_SECRET_KEY` | Live USD/EUR/GBP Sprint Pass & Pro subscriptions | `sk_live_...` from Stripe; activates `/api/v1/billing/checkout` Stripe sessions and `/billing` live status. |
| `STRIPE_WEBHOOK_SECRET` | Idempotent Stripe webhook verification | `whsec_...` for `https://jobsautopilot.co/api/v1/billing/webhook/stripe` (`checkout.session.completed`, `customer.subscription.updated`, `charge.refunded`). |
| `RAZORPAY_KEY_ID` *(optional)* | India PPP Grad/Sprint UPI & card checkout | Enable when accepting INR checkout on `/billing`. |
| `RAZORPAY_KEY_SECRET` *(optional)* | Razorpay signature & webhook verification | Pair with `RAZORPAY_KEY_ID`. |

### Custom Domain DNS (`jobsautopilot.co`)

1. Add `jobsautopilot.co` and `www.jobsautopilot.co` in **Vercel → Project → Settings → Domains**.
2. Point apex `A` record (`@`) to `76.76.21.21` (or Vercel-assigned DNS target) and `www` `CNAME` to `cname.vercel-dns.com`.
3. Verify SSL certificate issuance (`https://jobsautopilot.co`) and update `NEXT_PUBLIC_APP_ORIGIN` / extension `VITE_JA_WEB_ORIGIN` if overridden.
4. Confirm Resend DNS records (`DKIM` TXT, `SPF` TXT/MX on `send` subdomain) show **Verified** before sending the 20-user beta invite batch.

---

## 3. 20-Friend Closed Beta Protocol & Exact PMF Thresholds

Do **not** open broad paid acquisition until a controlled cohort of **20 active job-seeking beta testers** completes the full loop (Upload CV → Tailor/Export → Apply via Guided Apply / Extension → Submit Beta Feedback).

### Cohort Mix (Target 20 Users)
- **8** Software / Data / Infrastructure candidates (US & EU)
- **6** Product, Ops, or Finance candidates (non-SWE validation)
- **6** International / Visa-requiring candidates (UK, EU/DACH, Canada, APAC — testing A4 vs Letter & global boards)

### Beta Onboarding Flow (Per Tester)
1. Send the Incognito-ready URL (`https://jobsautopilot.co`), plus optional zip of `apps/extension/.output/chrome-mv3` for Chrome power users.
2. Ask each tester to tailor and export a CV for **at least 2 real open roles** from `/jobs`, apply on the employer ATS using **Copy Vault & Open Role**, and log submission via **I Submitted — Log to Applied**.
3. Require completion of the in-app **Beta Feedback** modal (`rating`, `betterThanOriginal`, role category, market, and 1-sentence note) plus a 5-minute async Loom/text follow-up after 14 days for callback tracking.

### Hard PMF & Launch Gates (Go / No-Go)

| Metric | Target Threshold | Data Source | Decision Rule |
|---|---|---|---|
| **Tailoring Quality ("Better than original CV")** | **`>= 60%`** answering `"yes"` | `/health` → `pmfBetterThanOriginalPct` | Below 60%: pause growth and upgrade tailoring/prompt quality before broader launch. |
| **Paid Sprint Pass Conversion** | **`>= 20` paid Sprint Passes** (`$12` / `$39` / `$79`) | Stripe Dashboard + `/billing` webhook events | Validates real willingness to pay without subscription dark patterns. |
| **Real Employer Interview Callbacks** | **`>= 5` verified interview invites** across cohort | 14-day beta check-ins + `/applications` stage moves | Proves human-confirmed, fact-locked applications convert past ATS filters. |
| **Upload-to-Export Activation** | **`>= 50%`** (`cv_uploaded -> export_*`) | `/health` → `cvUploadToExportRate` | Measures onboarding + CV Studio friction. |

---

## 4. Chrome Web Store Submission Steps

The MV3 extension package lives in `apps/extension` and builds cleanly via WXT (`wxt build`).

1. **Pre-Submission Verification:**
   ```bash
   pnpm --filter @ja/extension typecheck
   pnpm --filter @ja/extension lint
   pnpm --filter @ja/extension test
   pnpm --filter @ja/extension exec wxt build
   ```
2. **Inspect Output Bundle & Zip:**
   - Verify `apps/extension/.output/chrome-mv3/manifest.json` declares `"manifest_version": 3`, CSP `"script-src 'self'; object-src 'self'"`, and minimal permissions (`storage`, `activeTab`, `sidePanel`, `scripting`).
   - Create upload zip from inside the build directory:
     ```bash
     cd apps/extension/.output/chrome-mv3 && zip -r ../../jobsautopilot-mv3.zip .
     ```
3. **Upload in Chrome Web Store Developer Dashboard:**
   - Upload `apps/extension/jobsautopilot-mv3.zip`.
   - Copy **Title**, **Short Description** (`<= 132` chars), **Full Description**, **Single Purpose Statement**, **Permission Justifications**, and **Privacy Policy URL** (`https://jobsautopilot-iota.vercel.app/privacy`) directly from `apps/extension/CHROME_WEB_STORE_LISTING.md`.
   - Attach 1280×800 screenshots showing: (a) Side Panel Apply Queue, (b) Field Status Checklist + `"You always review and click Submit"` gate banner, and (c) Guided Apply Drawer integration.
   - Note for Reviewer: Extension is strictly human-in-the-loop (never clicks Submit/Apply, pauses on CAPTCHAs/logins/EEO attestations).
4. **Beta Unpacked Install (While CWS Review Is Pending):**
   - Share `chrome://extensions` → **Developer mode** → **Load unpacked** → `apps/extension/.output/chrome-mv3` (mirrored directly inside the topbar **Guided Apply Mode** popover).

---

## 5. Pre-Seed / Accelerator Pitch Data Room

### Market Comps & Differentiation Table (Verified Benchmarks)

| Competitor | Funding / Scale Comps | Core Model & Weakness | JobsAutopilot Edge |
|---|---|---|---|
| **AIApply** | **\$546K** raised (Haatch) | Automated mass-apply wizard; triggers ATS datacenter/bot flags, weekly/dual paywalls, trust/refund complaints | **Anti-bot HITL:** Residential-browser Guided Apply + Chrome Quick-Fill; zero auto-submit spam; transparent one-time Sprint pricing |
| **Simplify** | **\$4.2M** (YC) | Extension copilot overlay skewed toward US undergrad/new-grad SWE; AI tailoring gated behind recurring paywalls | **Global & Multi-Role:** 8 regional CV standards (Letter vs A4), non-SWE + SWE discovery, fact-locked tailoring from base CV |
| **Jobright** | **\$7.7M** raised / **\$10M ARR** | US-only AI job copilot; gated behind signup & \$39.99/mo Turbo tier; waitlisted agent hallucination risk | **Zero-Hallucination Provenance + Global:** Immediate on-device CV Studio preview before signup, EU/UK/APAC/US boards, deterministic fact checks |
| **Teal** | **\$7.5M Series A** | Manual resume builder & application tracker CRM; no native autofill and no direct-ATS fresh job discovery | **Closed-Loop Speed:** Live 45d-fresh direct ATS ingestion + 5-theme PDF/DOCX compiler + Answer Vault + Guided Apply in one flow |

### Live Investor Surface & Traction Snapshot Export

Before any investor call or accelerator application (YC, Techstars, pre-seed angels):
1. Share the public **Investor Overview** at `/investors` alongside [`Docs/INVESTOR_ONE_PAGER.md`](./INVESTOR_ONE_PAGER.md).
2. Confirm live public health & digest surfaces respond cleanly:
   - `GET /api/public/status` — non-secret platform readiness snapshot (safe to share externally).
   - `GET /api/public/digest-preview` — live rendered daily/weekly job match digest preview.
3. For internal operator metrics, set `JA_DEV_PLATFORM_ROLE=platform_admin` (local/internal env) and open `/health` (powered by `GET /api/v1/admin/traction` with verified operator sessions via `PLATFORM_ADMIN_EMAILS`). Without that role, `/health` and `/kill-switches` render the restricted operator access card linking to `/investors` and `/studio`.
4. Confirm all **System Readiness** indicators (`database`, `openrouter`, `resend`, `stripe`, `cronSecret`) show healthy configured status.
5. Click **Copy Investor Snapshot JSON** to capture:
   - Funnel conversion rates (`cv_uploaded` → `export_pdf`/`export_docx`/`export_cover_letter` → `guided_apply_opened` → `application_submitted` → `paywall_hit`)
   - Beta PMF score (`pmfBetterThanOriginalPct`, `avgBetaRating`, total feedback count)
   - Anonymized verbatim beta user quotes by role category and market
6. Attach the snapshot JSON alongside 3 anonymized before/after tailored PDF exports (US Letter SWE, EU/UK A4 Data/Infra, Product/Finance) and a 90-second screen recording of the 15-minute smoke test flow.

### Post-V12/V13 Live Verification Commands

```bash
# Public status & digest preview endpoints (replace host with production domain)
curl -sf https://jobsautopilot.co/api/public/status | jq .
curl -sf https://jobsautopilot.co/api/public/digest-preview | head -n 20

# Verify targeted V13 UI & gate checks locally
pnpm --filter @ja/web test v13-modals-admin
pnpm --filter @ja/web test v12-guided-apply-extension
pnpm --filter @ja/web test applied-drawer
```
