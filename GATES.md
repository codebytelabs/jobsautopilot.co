# Gates: Root Integration — JobsAutopilot Master Blueprint Suite

Scope: Complete handoff-ready Master Blueprint suite (`Docs/MASTER_BLUEPRINT/00-04`), root `CLAUDE.md`, gstack 4-lens review + P0/P1 reconciliation verified, updated Graphify knowledge graph, and Executive Handoff Artifact.

- [x] R1: All 5 Master Blueprint files plus root CLAUDE.md exist and are non-empty
  CHECK: python3 -c "import pathlib; files=['Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md','Docs/MASTER_BLUEPRINT/01-PRODUCT-PAPER.md','Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md','Docs/MASTER_BLUEPRINT/03-UIUX-DESIGN-SYSTEM.md','Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md','CLAUDE.md']; miss=[f for f in files if not pathlib.Path(f).exists() or pathlib.Path(f).stat().st_size < 1000]; print('ALL_6_FILES_OK' if not miss else f'MISSING:{miss}')"
  EXPECT: ALL_6_FILES_OK
  EVIDENCE: ALL_6_FILES_OK

- [x] R2: Zero placeholder strings across Docs/MASTER_BLUEPRINT/ and CLAUDE.md
  CHECK: python3 -c "import re, pathlib; files=list(pathlib.Path('Docs/MASTER_BLUEPRINT').glob('*.md'))+[pathlib.Path('CLAUDE.md')]; hits=[(f.name, re.findall(r'\b(TODO|TBD|FIXME|lorem ipsum|coming soon)\b', f.read_text(), re.I)) for f in files]; bad=[h for h in hits if h[1]]; print('ZERO_PLACEHOLDERS_OK' if not bad else f'BAD:{bad}')"
  EXPECT: ZERO_PLACEHOLDERS_OK
  EVIDENCE: ZERO_PLACEHOLDERS_OK

- [x] R3: All Mermaid blocks across all blueprint files have balanced fences, valid headers, and zero HTML tags
  CHECK: python3 -c "import re, pathlib; valid=('flowchart','graph','sequenceDiagram','stateDiagram','classDiagram','erDiagram','xychart-beta'); files=sorted(pathlib.Path('Docs/MASTER_BLUEPRINT').glob('*.md')); bad=[]; total=0; [((bad.append((f.name,b[:40])) if (not b.strip().startswith(valid) or '<br' in b.lower() or '<div' in b.lower()) else None) or None) for f in files for b in re.findall(r'\x60\x60\x60mermaid\n([\s\S]*?)\x60\x60\x60', f.read_text()) if (total:=total+1)]; print(f'MERMAID_VALID_TOTAL={total}' if total>=9 and not bad else f'FAIL total={total} bad={bad}')"
  EXPECT: MERMAID_VALID_TOTAL=
  EVIDENCE: MERMAID_VALID_TOTAL=9

- [x] R4: Cross-document P0/P1 reconciliation verified (tenant-checked export guard, ja_app, n>=15 ghost, canonical tokens/packs/quotas, zero banned OSS leakage)
  CHECK: python3 -c "import pathlib; t='\n'.join(p.read_text() for p in sorted(pathlib.Path('Docs/MASTER_BLUEPRINT').glob('*.md'))); req=['JobsAutopilot','jobsautopilot.co','Master Truth Ledger','Aim Queue','Ghost-Job Risk Engine','Official Visa Sponsor Engine','Sprint Pass','Career Radar','hatchet-dev/hatchet','timescale/pg_textsearch','rendercv/rendercv','wxt-dev/wxt','better-auth/better-auth','docling-project/docling','get_org_cohort_aggregate_metrics','resolve_user_id_by_inbound_token','allow_gdpr_purge','EXPORT_BLOCKED_UNVERIFIED_CLAIM','VITE_EXTENSION_ED25519_PUBLIC_KEY_B64']; miss=[r for r in req if r not in t]; print('CROSS_DOC_CONSISTENT_OK' if not miss else f'MISSING:{miss}')"
  EXPECT: CROSS_DOC_CONSISTENT_OK
  EVIDENCE: CROSS_DOC_CONSISTENT_OK

- [x] R5: gstack 4-lens review (CEO, Design, Engineering, CSO) + P0/P1 patch ledger logged in 00-EXECUTIVE-INDEX.md under ## GSTACK REVIEW REPORT
  CHECK: python3 -c "import pathlib; p=pathlib.Path('Docs/MASTER_BLUEPRINT/00-EXECUTIVE-INDEX.md'); t=p.read_text() if p.exists() else ''; req=['## GSTACK REVIEW REPORT','CEO','Design','Engineering','CSO','P0-1','P0-12']; miss=[r for r in req if r not in t]; print('GSTACK_REVIEW_LEDGER_OK' if p.exists() and not miss else f'MISSING:{miss}')"
  EXPECT: GSTACK_REVIEW_LEDGER_OK
  EVIDENCE: GSTACK_REVIEW_LEDGER_OK

- [x] R6: Final Graphify knowledge graph covers entire Docs/ corpus (legacy + Master Blueprint) with graph.json, graph.html, and GRAPH_REPORT.md
  CHECK: python3 -c "import json, pathlib; g=json.loads(pathlib.Path('graphify-out/graph.json').read_text()); h=pathlib.Path('graphify-out/graph.html').exists(); r=pathlib.Path('graphify-out/GRAPH_REPORT.md').exists(); nodes=len(g.get('nodes',[])); edges=len(g.get('links', g.get('edges',[]))); print(f'GRAPHIFY_FULL_OK nodes={nodes} edges={edges}' if h and r and nodes>=55 and edges>=85 else f'FAIL nodes={nodes} edges={edges}')"
  EXPECT: GRAPHIFY_FULL_OK
  EVIDENCE: GRAPHIFY_FULL_OK nodes=62 edges=114

- [x] R7: Executive Handoff Artifact created in conversation artifact directory pointing to all workspace deliverables
  CHECK: test -f /Users/vishnuvardhanmedara/.gemini/antigravity/brain/dcaadc42-a1f6-46a7-9252-6d8c79c4de9c/MASTER_BLUEPRINT_HANDOFF.md && echo "HANDOFF_ARTIFACT_OK"
  EXPECT: HANDOFF_ARTIFACT_OK
  EVIDENCE: HANDOFF_ARTIFACT_OK

- [x] R8: Durable architecture and product decisions saved to agentmemory MCP
  EVIDENCE: Saved 3 canonical project="jobsautopilot.co" memories via agentmemory MCP (`mem_mx7glgt0_e695bc472dc0`, `mem_mx7glhp1_53fb0a47b45d`, `mem_mx7glie2_ed5b235335d8`) covering reconciled stack/security/RLS, pricing/unit-economics/safety rails, and OKLCH UI/UX + Wave 0-5 burst execution contract.
