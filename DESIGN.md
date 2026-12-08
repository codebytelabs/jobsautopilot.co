# JobsAutopilot.co — Design System Specification (`V7`)

## Register Split
1. **Marketing (`brand` register — `/` & `/tools`):**
   - **Signature Element:** *The Living Paper Dossier* — a realistic, full-density 1-page CV sheet on the hero fold showing live cross-border formatting (US Letter, UK A4, DACH A4, GCC A4, APAC A4) next to a crisp 2-line `Source Serif 4` headline and immediate primary CTA above the `800px` fold.
   - **Anti-Slop Rules:** Zero pulsing hero eyebrow pills, zero multi-word gradient headline clichés, zero empty paper voids, zero repeated tracked-caps eyebrows above every heading, full mobile navigation drawer at `375px`.
2. **Workspace (`product` register — `/studio`, `/autopilot`, `/jobs`, `/applications`, `/onboarding`):**
   - **Paper-First `/studio`:** Spacious 2-pane workspace (`~38%` job & profile rail / `~62%` paper canvas). Controls compressed into **2 serene rows** (`≤ 22` interactive elements above the fold) so `≥ 65%` of the CV sheet renders above `y=800`. Zero clipped `<select>` controls or truncated tab labels.
   - **Single-Row Global Topbar:** `56px` height at `1280px` with sticky left sidebar (`lg:sticky lg:top-0 lg:h-dvh`).
   - **Distraction-Free `/onboarding`:** Centered setup canvas without app sidebar/topbar chrome, empty dropzone for real users unless sample workspace is requested, and primary footer actions visible above the fold.
   - **Accessibility & Craft Floor:** Semantic `<button>` and `<a href>` triggers (no clickable `<tr>`/`<div>` without interactive controls), visible `:focus-visible` cobalt rings everywhere, zero raw UI emojis (`⚡`, `🔒`), zero decorative pulsing status dots, `prefers-reduced-motion` honored on all animations.
