# Graph Report - Docs  (2026-12-04)

## Corpus Check
- 8 files · ~105,541 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 427 nodes · 601 edges · 25 communities (19 shown, 6 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.91)
- Token cost: 92,500 input · 16,300 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Cluster 0|Cluster 0]]
- [[_COMMUNITY_Cluster 1|Cluster 1]]
- [[_COMMUNITY_Cluster 2|Cluster 2]]
- [[_COMMUNITY_Cluster 3|Cluster 3]]
- [[_COMMUNITY_Cluster 4|Cluster 4]]
- [[_COMMUNITY_Cluster 5|Cluster 5]]
- [[_COMMUNITY_Cluster 6|Cluster 6]]
- [[_COMMUNITY_Cluster 7|Cluster 7]]
- [[_COMMUNITY_Cluster 8|Cluster 8]]
- [[_COMMUNITY_Cluster 9|Cluster 9]]
- [[_COMMUNITY_Cluster 10|Cluster 10]]
- [[_COMMUNITY_Cluster 11|Cluster 11]]
- [[_COMMUNITY_Cluster 12|Cluster 12]]
- [[_COMMUNITY_Cluster 13|Cluster 13]]
- [[_COMMUNITY_Cluster 14|Cluster 14]]
- [[_COMMUNITY_Cluster 15|Cluster 15]]
- [[_COMMUNITY_Cluster 16|Cluster 16]]
- [[_COMMUNITY_Cluster 17|Cluster 17]]
- [[_COMMUNITY_Cluster 18|Cluster 18]]
- [[_COMMUNITY_Cluster 19|Cluster 19]]
- [[_COMMUNITY_Cluster 20|Cluster 20]]
- [[_COMMUNITY_Cluster 21|Cluster 21]]
- [[_COMMUNITY_Cluster 23|Cluster 23]]
- [[_COMMUNITY_Cluster 24|Cluster 24]]

## God Nodes (most connected - your core abstractions)
1. `useAutopilot()` - 30 edges
2. `02-TECHNICAL-PAPER (38-Table PG16 Architecture)` - 14 edges
3. `Bullseye Product & Tech Spec` - 13 edges
4. `BorderlessApply Product & Tech Spec` - 12 edges
5. `restitchCvForJob()` - 10 edges
6. `00-EXECUTIVE-INDEX (Synthesis & gstack Review)` - 8 edges
7. `scoreJobAgainstLoop()` - 8 edges
8. `03-UIUX-DESIGN-SYSTEM (Archival Ledger x Flight Instrument)` - 7 edges
9. `04-BURST-AGENT-EXECUTION-PLAYBOOK (30 Tickets / 6 Waves)` - 7 edges
10. `01-PRODUCT-PAPER (Vision, ICPs, Pricing, GTM)` - 6 edges

## Surprising Connections (you probably didn't know these)
- `buildApplicationFromJob()` --calls--> `restitchCvForJob()`  [INFERRED]
  apps/web/src/lib/autopilot/engine-runner.ts → packages/core/src/tailoring/restitcher.ts
- `buildSeedApplication()` --calls--> `restitchCvForJob()`  [INFERRED]
  apps/web/src/lib/autopilot/seed-state.ts → packages/core/src/tailoring/restitcher.ts
- `processBatchJob()` --calls--> `scoreJobAgainstLoop()`  [INFERRED]
  apps/web/src/lib/autopilot/engine-runner.ts → packages/core/src/scoring/loop-matcher.ts
- `buildImportedPortalJob()` --calls--> `scoreJobAgainstLoop()`  [INFERRED]
  apps/web/src/lib/autopilot/engine-runner.ts → packages/core/src/scoring/loop-matcher.ts
- `Facts Ledger (Atomic Confirmed Facts)` --semantically_similar_to--> `Master Truth Graph + 5-Min Adaptive Interview`  [INFERRED] [semantically similar]
  Docs/ClaudeResearch-Bullseye-Product-and-Technical-Spec.md → Docs/Gemini-Research-product_technical_specification_borderlessapply.md

## Hyperedges (group relationships)
- **Zero-Hallucination Grounding & Verification Core** — bullseye_facts_ledger, bullseye_tailor_verify, borderless_truth_graph, borderless_rendercv [INFERRED 0.93]
- **High-Signal Discovery + Ghost + Visa Moat** — bullseye_ghost_engine, bullseye_det_fit_score, borderless_visa_engine, borderless_ats_connectors, borderless_3stage_funnel [INFERRED 0.90]
- **Safe Residential-IP HITL Execution Layer** — bullseye_apply_tiers, bullseye_mobile_handoff, bullseye_safety_rails, borderless_mv3_hitl [INFERRED 0.92]
- **Honest Anti-Churn Monetization & Retention Engine** — bullseye_sprint_pass, borderless_pricing, borderless_post_apply [INFERRED 0.88]
- **Zero-Hallucination & RLS Security Foundation** — bp_truth_ledger_schema, bp_rls_4roles, bp_export_guard_db, bp_rendercv_airgap, bp_promptfoo_gates [EXTRACTED 1.00]
- **Zero-Ambiguity Wave 0-5 Agent Delivery Spine** — bp_claude_md, bp_wave0_2_dag, bp_wave3_5_dag, bp_compose_env_bootstrap, bp_versioned_prompts [EXTRACTED 1.00]

## Communities (25 total, 6 thin omitted)

### Community 0 - "Cluster 0"
Cohesion: 0.06
Nodes (64): 3-Stage Match Funnel (SQL -> pgvector HNSW -> 10-Dim Rubric), Direct Public ATS Connectors (7 Engines) + Pinned JobSpy, Deterministic Country Compliance Engine (7 Jurisdictions), Multi-Model Tiered LLM Routing (LiteLLM + Langfuse), WXT Chrome Extension MV3 HITL (Shadow DOM + DataTransfer PDF), Post-Apply Retention (Inbound Email Alias + Interview Dossier + $5 Radar), Transparent Multi-Tier Pricing ($0 / $29 mo / $69 90d Pass / $5 Radar), Hybrid Stack (Next.js 15 + FastAPI Python + ARQ + Redis + PG16 + R2) (+56 more)

### Community 1 - "Cluster 1"
Cohesion: 0.05
Nodes (59): buildSeedApplication(), buildReasons(), collectVerifiedJobSkills(), computeScore(), hasCountryAlignment(), hasTitleAlignment(), LoopMatchResult, scoreJobAgainstLoop() (+51 more)

### Community 2 - "Cluster 2"
Cohesion: 0.06
Nodes (21): ActionHoldTray(), getHoldMeta(), HoldApplicationCard(), HoldMeta, ActiveLoopsGrid(), QuickDraftState, CommandHeader(), CycleStatusBanner() (+13 more)

### Community 3 - "Cluster 3"
Cohesion: 0.06
Nodes (16): CustomJobImportInput, ImportJobModal(), ImportJobModalProps, useEscapeClose(), DEFAULT_FILTERS, JobsPortalView(), COUNTRY_OPTIONS, LoopPillsRow() (+8 more)

### Community 4 - "Cluster 4"
Cohesion: 0.09
Nodes (12): ApplicationDrawer(), DrawerTab, formatPacketText(), triggerPacketDownload(), AppliedBoard(), BOARD_COLUMNS, STAGE_OPTIONS, StageColumnDef (+4 more)

### Community 5 - "Cluster 5"
Cohesion: 0.1
Nodes (10): AppTopbar(), AUTOPILOT_MODES, COUNTRIES, DEFAULT_DRAFT, LoopFormDraft, NewLoopModal(), STRETCH_MODES, useEscapeClose() (+2 more)

### Community 6 - "Cluster 6"
Cohesion: 0.15
Nodes (17): AutopilotContext, AutopilotContextValue, AutopilotProvider(), OnboardingCompletionPayload, StateUpdater, useCycleAndApplyActions(), useLoopAndProfileActions(), useWorkspaceFlowActions() (+9 more)

### Community 7 - "Cluster 7"
Cohesion: 0.16
Nodes (17): classifyCompanionStatus(), collectFieldValues(), CompanionCandidateBasics, CompanionFieldInput, CompanionPageSignals, CompanionStatus, fieldBlob(), pickScreeningAnswer() (+9 more)

### Community 8 - "Cluster 8"
Cohesion: 0.13
Nodes (5): BaseCvEditor(), COUNTRY_OPTIONS, LoopStudioPanel(), WORK_MODES, ProfilesStudio()

### Community 9 - "Cluster 9"
Cohesion: 0.22
Nodes (8): SEED_BASE_CV, SEED_LOOPS, AppSpecTuple, EventTuple, INITIAL_AUTOPILOT_STATE, SEED_ACTIVITY_ROWS, SEED_APPLICATION_SPECS, SEED_SETTINGS

### Community 10 - "Cluster 10"
Cohesion: 0.2
Nodes (3): DEMO_SCENARIOS, DemoLoopScenario, DemoStatusItem

### Community 11 - "Cluster 11"
Cohesion: 0.28
Nodes (5): OnboardingWizard(), renderActiveStep(), useWizardState(), WIZARD_STEPS, WizardConfig

### Community 12 - "Cluster 12"
Cohesion: 0.22
Nodes (4): COUNTRY_CHIPS, StepRegionsComp(), StepRegionsCompProps, WORK_MODE_OPTIONS

### Community 13 - "Cluster 13"
Cohesion: 0.29
Nodes (5): AtsProvider, JobStatus, JobTuple, RAW_JOB_TUPLES, SEED_PORTAL_JOBS

### Community 14 - "Cluster 14"
Cohesion: 0.29
Nodes (3): StepRoleLoops(), StepRoleLoopsProps, STRETCH_OPTIONS

### Community 15 - "Cluster 15"
Cohesion: 0.29
Nodes (4): MODE_OPTIONS, ModeOption, StepAutonomyLaunch(), StepAutonomyLaunchProps

### Community 16 - "Cluster 16"
Cohesion: 0.33
Nodes (4): badgeToneClass(), BentoCard(), CAPABILITIES, CapabilityCard

### Community 20 - "Cluster 20"
Cohesion: 0.33
Nodes (3): FooterLink, PRODUCT_LINKS, UTILITY_LINKS

## Ambiguous Edges - Review These
- `TypeScript Monorepo (Next.js + Drizzle + Inngest + Playwright PDF)` → `Hybrid Stack (Next.js 15 + FastAPI Python + ARQ + Redis + PG16 + R2)`  [AMBIGUOUS]
  Docs/ClaudeResearch-Bullseye-Product-and-Technical-Spec.md · relation: conceptually_related_to

## Knowledge Gaps
- **112 isolated node(s):** `Post-Apply Retention (Inbound Email Alias + Interview Dossier + $5 Radar)`, `6 Global PMET/Switchers ICPs & 8 Corridors`, `Wave 1 Tier A/B/C Explicit Cut Priority`, `05 Autopilot v2 Burst Spec`, `Multi-Profile Role Loops (profile_loops)` (+107 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `TypeScript Monorepo (Next.js + Drizzle + Inngest + Playwright PDF)` and `Hybrid Stack (Next.js 15 + FastAPI Python + ARQ + Redis + PG16 + R2)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `useAutopilot()` connect `Cluster 2` to `Cluster 3`, `Cluster 4`, `Cluster 5`, `Cluster 6`, `Cluster 8`, `Cluster 11`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Why does `scoreJobAgainstLoop()` connect `Cluster 1` to `Cluster 6`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Why does `buildImportedPortalJob()` connect `Cluster 6` to `Cluster 1`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `restitchCvForJob()` (e.g. with `buildApplicationFromJob()` and `buildSeedApplication()`) actually correct?**
  _`restitchCvForJob()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Post-Apply Retention (Inbound Email Alias + Interview Dossier + $5 Radar)`, `6 Global PMET/Switchers ICPs & 8 Corridors`, `Wave 1 Tier A/B/C Explicit Cut Priority` to the rest of the system?**
  _112 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Cluster 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._