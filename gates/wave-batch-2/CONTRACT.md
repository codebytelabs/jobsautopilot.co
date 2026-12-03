# Wave batch 2 contract

Parent owns `services/engine/app/main.py`, lockfiles, `uv.lock`, `pyproject.toml`, and `apps/web/vitest.config.ts`. Agents do not git commit and do not edit those files.

Routers export `router` and do not call `include_router` on the app. Parent mounts them after the leaves land.

## Frozen HTTP shapes

Interview, owned by JA-007, consumed by JA-008:

- `POST /api/v1/onboarding/interview/turn` body `{ message: string, turn_index: number }`
- SSE events: `delta` `{ text: string }`, `extracted_nodes` `{ nodes: TruthNode[] }`, `done` `{ is_complete: boolean, turn_index: number }`
- Hard stop at turn 8 with `is_complete: true`

Truth nodes, owned by JA-007:

- `GET /api/v1/truth-nodes`
- `POST /api/v1/truth-nodes`
- `PATCH /api/v1/truth-nodes/{id}`
- `DELETE /api/v1/truth-nodes/{id}`
- `POST /api/v1/truth-nodes/batch-confirm`
- Node fields: `id`, `node_type`, `canonical_text`, `status` (`extracted|confirmed|edited|rejected`), `source`, `extraction_conf`, `confirmed_at`

Consents, owned by JA-008 only:

- `GET /api/v1/privacy/consents`
- `PUT /api/v1/privacy/consents` body `{ age_confirmed_18: boolean, grants: { purpose: string, granted: boolean, policy_version: string }[] }`
- Reject progression when `age_confirmed_18` is false or a mandatory grant is missing.

Job import, owned by JA-014:

- `POST /api/v1/jobs/import` body `{ url?: string, text?: string }`
- LinkedIn hosts return 422 with: `We respect LinkedIn's terms and never scrape it. Paste the job description text directly instead.`
- `mycareersfuture.gov.sg` is tagged `apply_tier: "T0"`

Ghost result, owned by JA-013, not imported by other leaves this batch:

- `{ score: number, risk: "low"|"medium"|"high", penalty: number, reasons: string[] }`
- `penalty` is 0 through -20
- Reasons say "High ghost-job risk signals". Never "fake jobs" or a named accusation.

Compile response, owned by JA-016, client owned by JA-017:

- `POST /compile` → `{ pdf_base64, page_count, last_page_fill_ratio, ats_parse_score, compile_ms }`

## Do not cross

- JA-007: interview, truth-node routes, `app/routers/interview.py`, `app/routers/truth_nodes.py`
- JA-008: `(app)/onboarding`, `(app)/ledger`, `components/onboarding`, `components/truth-ledger`, privacy consents route, onboarding tests
- JA-013: `packages/core/src/jobs/**` except do not delete the version constant, `canonicalize.py`, `ghost_reaper.py`
- JA-014: `jd_sanitizer.py`, `jd_extractor.py`, `url_importer.py`, `routers/jobs_import.py`, `fixtures/jds/**`. Do not import `canonicalize.py`.
- JA-016: `services/rendercv-sandbox/**` only. Do not edit `uv.lock`.
- JA-017: `packages/core/src/docx/**`, `packages/country-packs/templates/**`, `services/engine/app/rendering/**`. Do not edit country pack JSON or `packages/country-packs/src/**`.

AI calls go through `run_routed_call` / `wrap_untrusted_jd` with an injected generate port. No live model calls. No LiteLLM. No new dependencies.
