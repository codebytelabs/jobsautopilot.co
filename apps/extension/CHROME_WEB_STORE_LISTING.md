# Chrome Web Store Listing — JobsAutopilot Quick-Fill Companion

## Store Metadata

- **Title:** JobsAutopilot — Human-Confirmed ATS Quick-Fill Companion
- **Short Description (120 / 132 chars):**
  `Pre-fill ATS job applications from your fact-locked CV and Answer Vault. You review every field and always click Submit.`
- **Category:** Productivity
- **Language:** English
- **Privacy Policy URL:** `https://jobsautopilot-iota.vercel.app/privacy`
- **Support / Homepage URL:** `https://jobsautopilot-iota.vercel.app`

---

## Full Description

JobsAutopilot is a human-in-the-loop (HITL) job application companion built to eliminate repetitive ATS form entry without spam bots or fabricated claims.

### How It Works
1. **Tailor in JobsAutopilot:** Upload your base CV on-device, match against verified open roles, and generate a tailored PDF/DOCX CV plus grounded screening Q&A drafts from your Answer Vault.
2. **Open Any Supported ATS Form:** Navigate to Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Recruitee, Personio, or standard HTML/ARIA application forms.
3. **Quick-Fill with Full Transparency:** The companion highlights standard profile fields it pre-fills, flags custom screening drafts for your review, skips honeypot fields, and pauses automatically on CAPTCHAs, login walls, or EEO/attestation sections.
4. **You Always Click Submit:** JobsAutopilot never auto-submits applications in the background. You inspect every answer, attach your tailored CV, and click Submit yourself from your own browser session.

### Built-In Safety Guarantees
- **Zero Auto-Submit:** Hard-coded human submit gate — the extension never clicks Submit or Apply buttons.
- **Zero Hallucination Policy:** Prefills strictly from your saved CV profile and Answer Vault.
- **Honeypot & Sensitive Field Filtering:** Automatically skips hidden anti-bot trap inputs and never guesses EEO or legal attestation fields.
- **Signed Remote Config:** Adapter selectors refresh only through Ed25519-signed configuration payloads from JobsAutopilot.

---

## Single Purpose Statement

JobsAutopilot assists job seekers by pre-filling standard application form fields and displaying their saved Answer Vault drafts inside ATS job application pages for human review prior to manual submission.

---

## Permission Justifications (Every Field in `manifest.json`)

| Manifest Entry | Exact Value | Justification |
|---|---|---|
| `storage` | `"storage"` | Persists the user's locally cached extension pairing session, signed remote adapter config (`REMOTE_CONFIG_CACHE_KEY`), and companion UI state in `chrome.storage.local`. |
| `activeTab` | `"activeTab"` | Allows the user-invoked side panel / action click to read the active job application tab URL and match the right ATS adapter only when the user interacts with the extension. |
| `sidePanel` | `"sidePanel"` | Renders the persistent JobsAutopilot Apply Queue & field status checklist in Chrome's native Side Panel (`sidepanel.html`) while the candidate reviews the ATS form. |
| `scripting` | `"scripting"` | Injects or communicates with field-detection helpers on user-approved ATS pages when populating standard inputs and mounting the Shadow DOM status banner. |
| `host_permissions` | 9 explicit ATS origins (`boards.greenhouse.io`, `job-boards.greenhouse.io`, `jobs.lever.co`, `jobs.ashbyhq.com`, `*.myworkdayjobs.com`, `jobs.smartrecruiters.com`, `*.recruitee.com`, `*.jobs.personio.com`, `*.jobs.personio.de`) | Enables immediate adapter resolution and non-destructive field pre-fill on Tier-1 ATS application hosts without requesting broad `<all_urls>` host permissions. |
| `optional_host_permissions` | `"https://*/*"` | Requested strictly on-demand via Chrome's runtime permission prompt only if the candidate uses the Smart ARIA T2 fallback on a custom company careers domain outside the 9 pre-listed ATS hosts. |
| `content_scripts` | `matches: ["<all_urls>"]`, `js: ["content-scripts/content.js"]` | Runs a lightweight read-only check on page load that enforces `humanMustSubmit()`, detects CAPTCHAs, plans non-destructive field matches via `resolveAdapter`, and observes confirmation text. For Chrome Web Store review, restrict `content_scripts.matches` to the 9 ATS origins + JobsAutopilot web origins if reviewer policy requests narrower static matching. |
| `content_security_policy` | `"script-src 'self'; object-src 'self'"` | Enforces strict MV3 self-only script execution with zero remote code evaluation (`eval` or external scripts blocked). |

---

## Privacy & Data Use Disclosure

- **Privacy Policy:** `https://jobsautopilot-iota.vercel.app/privacy`
- **Data Handling:**
  - Candidate CVs, Answer Vault entries, and screening answers are used solely to populate forms on the candidate's active tab at their request.
  - JobsAutopilot does **not** sell candidate data, inject ads, monitor unrelated browsing history, or train third-party AI models on user resumes or form submissions.
  - No credentials, payment details, or sensitive demographic/EEO fields are harvested or transmitted.
