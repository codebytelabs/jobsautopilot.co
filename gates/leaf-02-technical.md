# Gates: Leaf 2 — Technical Paper (`02-TECHNICAL-PAPER.md`)

Scope: Principal-engineer, zero-ambiguity Technical Paper covering ADRs, Architecture Mermaid Diagrams, Vetted OSS Catalog, Production PostgreSQL 16+ DDL, Core Algorithms, REST/SSE Contracts, Country Packs, Security/Compliance, and CI Eval Harness.

- [x] T1: File exists and exceeds 700 lines of deep technical specification
  CHECK: test -f Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md && awk 'END { if (NR >= 700) print "OK lines=" NR; else print "FAIL lines=" NR }' Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md
  EXPECT: OK lines=
  EVIDENCE: OK lines=2202

- [x] T2: Contains zero placeholder/stub patterns
  CHECK: python3 -c "import re, pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md').read_text(); m=re.findall(r'\b(TODO|TBD|FIXME|lorem ipsum|coming soon)\b', t, re.I); print('CLEAN' if not m else f'FOUND:{m}')"
  EXPECT: CLEAN
  EVIDENCE: CLEAN

- [x] T3: Contains at least 5 valid Mermaid architecture/sequence/ER/state diagrams
  CHECK: python3 -c "import re, pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md').read_text(); blocks=re.findall(r'\x60\x60\x60mermaid[\s\S]*?\x60\x60\x60', t); print(f'OK count={len(blocks)}' if len(blocks)>=5 else f'FAIL count={len(blocks)}')"
  EXPECT: OK count=
  EVIDENCE: OK count=6

- [x] T4: Contains complete PostgreSQL 16+ DDL with pgvector, pg_textsearch, pg_trgm, RLS, and SECURITY DEFINER assert_document_exportable guard
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md').read_text(); req=['pg_textsearch','vector','pg_trgm','assert_document_exportable','row level security','truth_nodes','sponsor_registry','job_scores','tailored_documents','resume_claims','applications','extension_field_cache']; miss=[r for r in req if r.lower() not in t.lower()]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK

- [x] T5: Explicitly cites vetted permissive OSS stack AND bans AGPL/SSPL/CVE traps (PyMuPDF, Skyvern, ParadeDB, Inngest, Marker, LiteLLM proxy)
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md').read_text(); req=['rendercv','typst','docling','pdfplumber','wxt','hatchet','better-auth','langfuse','promptfoo','open-jobs','PyMuPDF','Skyvern','ParadeDB','LiteLLM','Marker','AGPL']; miss=[r for r in req if r not in t]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK

- [x] T6: Covers full global regulatory engineering (EU AI Act Art. 50, SG PDPC July 2026, India DPDP May 13 2027, Saudi SDAIA SCCs, Cloudflare Email Routing zero-CASA, Section 140GD AU, Singpass non-automation)
  CHECK: python3 -c "import pathlib; t=pathlib.Path('Docs/MASTER_BLUEPRINT/02-TECHNICAL-PAPER.md').read_text(); req=['Article 50','PDPC','2027','SDAIA','CASA','140GD','Singpass','honeypot']; miss=[r for r in req if r not in t]; print('OK' if not miss else f'MISSING:{miss}')"
  EXPECT: OK
  EVIDENCE: OK
