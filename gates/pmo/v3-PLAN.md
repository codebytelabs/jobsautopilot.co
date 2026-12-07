# v3 PMO plan

Spec: `Docs/MASTER_BLUEPRINT/06-GLOBAL-STUDIO-V3-BURST-SPEC.md` (`GS-01`..`GS-14`).

## Already in the tree

| Ticket | Evidence |
|---|---|
| GS-01 | `global-atlas.ts`, `archetype-resolver.ts`, `studio-v3.ts`, country index re-exports |
| GS-02 | Python and TS verifiers with scope inflation; eval file has 160 `should_block` rows |
| GS-03 | `restitcher.ts`, `role-expander.ts`, `outreach-drafter.ts` |
| GS-04 | `admin-guard.ts` `requireVerifiedAdmin`; kill-switch route uses it |
| GS-07 | `global-location-picker.tsx`, `currency-selector.tsx`, `open-intent-box.tsx` |

Parent has not re-run those five verification commands in this turn.

## Frontier now

| Ticket | Why now |
|---|---|
| GS-05 | No `cv-compiler.ts` or template route |
| GS-06 | 14 boards, seed copy still says Auto-applied |
| GS-08 | Landing hero is not the split dropzone |
| GS-09 | Onboarding has no processing telemetry |

## Held until this frontier lands

GS-10, GS-11, GS-12 need compiler exports or new autopilot actions. GS-13 wires the studio route. GS-14 is the full gate.
