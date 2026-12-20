export const SCORING_MODEL_VERSION = 'rubric_v2.0' as const;

export { hardFilter } from './filters';
export type { FilterDecision, FilterJob, FilterPrefs } from './filters';
export { gradeFor } from './grades';
export { scoreJob, usableSkills } from './rubric';
export type { RubricInput, ScoreCard, ScoreFact } from './rubric';
export * from './loop-matcher';
export * from './location-match';
export * from './ranking';
export { evaluateEligibilityGate } from './eligibility-gate';
export type {
  EligibilityGateInput,
  EligibilityGateResult,
  EligibilityStatus,
} from './eligibility-gate';
