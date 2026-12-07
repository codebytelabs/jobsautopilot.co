# v3 PMO status

Updated: 2026-12-05 15:22. Nothing is running.

## Done this wave (parent re-ran the gate)

GS-08 split hero. Landing test 3 passed. INVARIANTS PASS.
GS-06 honest boards. Autopilot suite 19 passed. 24 boards. No "Auto-applied" copy in `apps/web/src/lib`. INVARIANTS PASS.
GS-09 onboarding. 4 passed. INVARIANTS PASS. Location picker, open intent, and telemetry are on the wizard.
GS-05 compiler. cv-compiler tests 4 passed. Web typecheck passes. City names such as San Francisco resolve again.
GS-10 studio panes. Invariants pass. Web typecheck passes after the answer-vault guard.
GS-12 shell and CRM. Web suite 100 passed. INVARIANTS PASS. Studio link, location picker, and follow-up pill are in the shell.
GS-11 paper CV. Web typecheck passes. INVARIANTS PASS.
GS-13 studio bridge. Extension tests 26 passed. Web typecheck passes. INVARIANTS PASS. No submit call in the extension.
GS-14 studio gate. 6 passed. INVARIANTS PASS. FABRICATION_RATE=0.0000 on 160 rows (120 adversarial, 40 valid).

## Re-gated this turn

GS-01 and GS-03: core lint clean, core tests 75 passed (atlas 24, restitcher 5, role expander 5).
GS-02: tailoring pytest 11 passed, FABRICATION_RATE=0.0000 on 160 rows.
GS-04: admin and relay tests 19 passed. Web lint clean.
GS-07: web lint clean. INVARIANTS PASS after the hero file was split to 260 lines.

## UAT gap (still open)

A signed-in user still cannot walk live jobs from their own confirmed facts through tailor and export. `/queue` redirects to sign-in, and the studio feed is the autopilot workspace sample, not a live signed-in job pull.

## In progress

None.
