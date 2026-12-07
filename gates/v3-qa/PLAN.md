# PLAN: JobsAutopilot v3 Complete Verification & E2E Frontend Validation (`G1`..`G6`)

> Combines `/unlazy` ledger enforcement, `/ponytail` minimal fix discipline, `/gstack` QA completeness, and `/graphify` AST synchronization after all code edits.

## Parallel Verification Structure

- **Fix (`G1`)**: Export `formatSalaryFloor` from `@ja/core/country` and wire into `apps/web/src/components/autopilot/loop-card.tsx` and `apps/web/src/lib/autopilot/engine-runner.ts` so chosen loop currencies (`EUR`, `GBP`, `SGD`, `JPY`, etc.) render accurately instead of hardcoded `$`.
- **Static, Unit & Eval Sweep (`G2`, `G3`)**: `check-invariants.mjs`, `check-banned-deps.mjs`, `turbo run typecheck lint test`, `@ja/web build`, `pytest` (`engine` + `rendercv-sandbox`), and `160`-case fabrication eval (`eval_cli.py`).
- **Live Server API + Browser QA (`G4`, `G5`)**: Clean `next start -p 3000` verification of public/admin APIs, interactive walkthrough across `/onboarding -> /autopilot` (`EUR` check), `/jobs`, `/applied`, `/profiles`, `/settings`, `/kill-switches`, `/tools/*`, plus mobile `390x844` responsiveness on `/studio` and `/` with `0` console/5xx errors.
- **Graphify & Git (`G6`)**: Run `graphify update .`, verify clean git tree, commit and push any fixes to `origin main`.
