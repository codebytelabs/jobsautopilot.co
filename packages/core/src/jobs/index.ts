export const JOB_DEDUPE_ALGORITHM_VERSION = '2.0.0' as const;

export { canonicalKey, mergePostings, SOURCE_RANK } from './dedupe';
export type { CanonicalInput, JobSource, MergedPosting } from './dedupe';
export { scoreGhost } from './ghost';
export type { GhostInput, GhostResult, GhostRisk } from './ghost';
export { sanitizeAndGuardPosting } from './posting-guard';
export type {
  PostingGuardFindings,
  PostingGuardMode,
  PostingGuardResult,
  PostingGuardVerdict,
} from './posting-guard';
export { normalizeSalary } from './salary';
export type { NormalizedSalary, SalaryInput, SalaryPeriod } from './salary';
export { canonicalMaterial, normalizeToken, sha256Hex } from './text';
