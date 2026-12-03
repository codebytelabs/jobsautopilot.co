# Gates: Leaf 4 — Burst Dev Agent Execution Playbook (`04-BURST-AGENT-EXECUTION-PLAYBOOK.md`)

Scope: Zero-ambiguity monorepo scaffold, 30 DAG-ordered parallel tracer-bullet tickets across 6 waves with disjoint file ownership, versioned LLM prompt templates, Docker/Env bootstrap, and runnable test/eval commands so burst dev agents build blindly.

- [x] B1: File exists and exceeds 650 lines of concrete build instructions, tickets, prompts, and configs
  CHECK: test -f Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md && awk 'END { if (NR >= 650) print "OK lines=" NR; else print "FAIL lines=" NR }' Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md
  EXPECT: OK lines=
  EVIDENCE: OK lines=2112

- [x] B2: Contains zero placeholder/stub patterns
  CHECK: python3 -c "import re, pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md').read_text(); m=re.findall(r'\b(TODO|TBD|FIXME|lorem ipsum|coming soon)\b', t, re.I); print('CLEAN' if not m else f'FOUND:{m}')"
  EXPECT: CLEAN
  EVIDENCE: CLEAN

- [x] B3: Contains all 30 numbered tracer-bullet tickets (JA-001 through JA-030) organized across 6 Waves (Wave 0 to Wave 5) with DAG Mermaid diagram
  CHECK: python3 -c "import re, pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md').read_text(); ids=sorted(set(re.findall(r'JA-0[0-3][0-9]', t))); m=re.findall(r'\x60\x60\x60mermaid[\s\S]*?\x60\x60\x60', t); print(f'OK tickets={len(ids)} mermaid={len(m)}' if len(ids)>=30 and len(m)>=1 else f'FAIL tickets={len(ids)} mermaid={len(m)}')"
  EXPECT: OK tickets=30
  EVIDENCE: OK tickets=30 mermaid=1

- [x] B4: Includes complete versioned LLM prompt templates (with XML untrusted-JD boundaries), docker-compose.yml blueprint, .env.example matrix, and promptfoo CI eval configuration
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/04-BURST-AGENT-EXECUTION-PLAYBOOK.md').read_text(); req=['<UNTRUSTED_JD_','truth_node_ids','docker-compose','promptfoo','.env.example','Do NOT Touch','Verification Gate','assert_document_exportable']; miss=[r for r in req if r not in t]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK
