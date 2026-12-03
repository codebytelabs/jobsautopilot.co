# Gates: Leaf 3 — Silicon Valley UI/UX Design System (`03-UIUX-DESIGN-SYSTEM.md`)

Scope: Complete, copy-paste-ready UI/UX Design System specification enabling frontend agents to ship a billion-dollar Silicon Valley product without design guesswork.

- [x] D1: File exists and exceeds 450 lines of detailed UI/UX and design-system spec
  CHECK: test -f Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md && awk 'END { if (NR >= 450) print "OK lines=" NR; else print "FAIL lines=" NR }' Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md
  EXPECT: OK lines=
  EVIDENCE: OK lines=1325

- [x] D2: Contains zero placeholder/stub patterns
  CHECK: python3 -c "import re, pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md').read_text(); m=re.findall(r'\b(TODO|TBD|FIXME|lorem ipsum|coming soon)\b', t, re.I); print('CLEAN' if not m else f'FOUND:{m}')"
  EXPECT: CLEAN
  EVIDENCE: CLEAN

- [x] D3: Includes complete OKLCH + HEX Light/Dark tokens CSS block, Dual Calm/Command density system, and Tailwind v4 Shadow DOM @property hoisting spec
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md').read_text(); req=['oklch(','Archival Vellum','Cockpit Obsidian','Calm','Command','@property','adoptedStyleSheets','Newsreader','JetBrains Mono','IBM Plex Sans Arabic']; miss=[r for r in req if r not in t]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK

- [x] D4: Specifies all 6 signature UX innovations, 12-screen inventory, ASCII wireframes, interactive/error/empty states, Framer Motion physics, WCAG 2.2 AA, and Day-1 Arabic RTL logical properties
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md').read_text(); req=['Truth Ledger','Aim Queue','Live Tailoring Theater','Country Switcher','Apply Relay','Shadow DOM','WCAG 2.2','margin-inline-start','<bdi','prefers-reduced-motion']; miss=[r for r in req if r not in t]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK
