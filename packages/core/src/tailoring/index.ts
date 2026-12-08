export const TAILORING_PIPELINE_VERSION = '2.0.0' as const;

export { bulletProvenance } from './diff';
export type { BulletProvenance } from './diff';
export { decideExport, EXPORT_BLOCKED_UNVERIFIED_CLAIM } from './export';
export type { ExportClaim, ExportDecision } from './export';
export { TAILOR_STAGES, tailorSse } from './stages';
export type { TailorStage } from './stages';
export * from './restitcher';
export * from './fact-verifier';
export * from './role-expander';
export * from './outreach-drafter';
export * from './cv-compiler';
export * from './skill-categorizer';
export * from './cv-document';
export * from './ats-verifier';
export {
  rewriteBulletsWithFactLock,
  verifyRestitchedBullet,
} from './llm-restitcher';
export type {
  LlmRewriteFn,
  LlmTailorInput,
  LlmTailorOutput,
  TailorMode,
} from './llm-restitcher';
export { buildInterviewPrepDossier } from './interview-prep';
export type {
  DomainPrepQuestion,
  InterviewPrepDossier,
  StarPromptCard,
} from './interview-prep';
