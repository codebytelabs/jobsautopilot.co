export const TAILORING_PIPELINE_VERSION = '2.0.0' as const;

export { bulletProvenance } from './diff';
export type { BulletProvenance } from './diff';
export { decideExport, EXPORT_BLOCKED_UNVERIFIED_CLAIM } from './export';
export type { ExportClaim, ExportDecision } from './export';
export { verifyDocumentClaimsBeforeExport } from './export-claim-guard';
export type { ExportClaimGuardInput, ExportClaimGuardResult } from './export-claim-guard';
export { TAILOR_STAGES, tailorSse } from './stages';
export type { TailorStage } from './stages';
export * from './restitcher';
export * from './screening-answers';
export * from './fact-verifier';
export * from './role-expander';
export * from './outreach-drafter';
export * from './cv-compiler';
export * from './skill-categorizer';
export * from './cv-document';
export * from './rendercv-yaml';
export * from './ats-verifier';
export { detectEchoTraps } from './echo-trap-detector';
export type { EchoTrapHit, EchoTrapInput, EchoTrapKind, EchoTrapReport } from './echo-trap-detector';
export {
  OPENROUTER_FALLBACK_MODEL,
  OPENROUTER_PRIMARY_MODEL,
  clearBulletPolishCache,
  polishOverlayWithFactLock,
  rewriteBulletsWithFactLock,
  sha256Hex,
  verifyRestitchedBullet,
} from './llm-restitcher';
export type {
  BatchedPolishFn,
  LlmRewriteFn,
  LlmTailorInput,
  LlmTailorOutput,
  LlmTailorV2Input,
  LlmTailorV2Options,
  LlmTailorV2Output,
  PolishBatchItem,
  PolishBatchItemResult,
  PolishProviderUsed,
  TailorMode,
} from './llm-restitcher';
export { buildInterviewPrepDossier } from './interview-prep';
export type {
  DomainPrepQuestion,
  InterviewPrepDossier,
  StarPromptCard,
} from './interview-prep';
