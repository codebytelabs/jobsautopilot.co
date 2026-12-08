import type { PromptId, TaskTier } from './prompt-loader';

export const MODEL_FAMILIES = ['google', 'anthropic', 'openai', 'openrouter'] as const;
export type ModelFamily = (typeof MODEL_FAMILIES)[number];

export const TASK_NAMES = [
  'jd_extract',
  'ghost_rubric',
  'custom_qa',
  'interview_turn',
  'gap_questions',
  'resume_drafter',
  'interview_dossier',
  'fact_check_reviewer',
  'cv_normalize',
  'cv_bullet_polish',
] as const;

export type TaskName = (typeof TASK_NAMES)[number];

export interface RouteDecision {
  readonly task: TaskName;
  readonly tier: TaskTier;
  readonly promptId: PromptId;
  readonly modelFamily: ModelFamily;
  readonly modelId: string;
  readonly temperature: number;
  readonly maxOutputTokens: number;
  readonly promptCache: boolean;
}

interface RouteRow {
  readonly tier: TaskTier;
  readonly promptId: PromptId;
  readonly modelFamily: ModelFamily;
  readonly modelId: string;
  readonly temperature: number;
  readonly maxOutputTokens: number;
  readonly promptCache: boolean;
}

export const TIER_MODEL_IDS: Readonly<Record<TaskTier, readonly string[]>> = {
  budget: ['gemini-2.5-flash', 'claude-3-5-haiku-latest', 'gpt-4o-mini', 'deepseek/deepseek-v4.1-flash-1017'],
  frontier: ['claude-sonnet-4-5-20250929', 'gpt-5'],
  verifier: ['gemini-2.5-pro', 'gpt-4.1'],
};

export const ROUTE_TABLE: Readonly<Record<TaskName, RouteRow>> = {
  jd_extract: route('budget', 'jd-extract', 'google', 'gemini-2.5-flash', 0, 1200, false),
  ghost_rubric: route('budget', 'ghost-specificity', 'google', 'gemini-2.5-flash', 0, 500, false),
  custom_qa: route('budget', 'ats-custom-qa', 'anthropic', 'claude-3-5-haiku-latest', 0.1, 1400, true),
  interview_turn: route('budget', 'onboarding-interview', 'anthropic', 'claude-3-5-haiku-latest', 0.2, 900, true),
  gap_questions: route('budget', 'gap-questions', 'google', 'gemini-2.5-flash', 0.2, 800, false),
  resume_drafter: route('frontier', 'resume-drafter', 'anthropic', 'claude-sonnet-4-5-20250929', 0.15, 3200, true),
  interview_dossier: route('frontier', 'interview-dossier', 'anthropic', 'claude-sonnet-4-5-20250929', 0.25, 2800, true),
  fact_check_reviewer: route('verifier', 'fact-check-reviewer', 'google', 'gemini-2.5-pro', 0, 1800, false),
  cv_normalize: route('budget', 'cv-normalize', 'openrouter', 'deepseek/deepseek-v4.1-flash-1017', 0, 4000, false),
  cv_bullet_polish: route('budget', 'cv-bullet-polish', 'openrouter', 'deepseek/deepseek-v4.1-flash-1017', 0.15, 2400, true),
};

function route(
  tier: TaskTier,
  promptId: PromptId,
  modelFamily: ModelFamily,
  modelId: string,
  temperature: number,
  maxOutputTokens: number,
  promptCache: boolean,
): RouteRow {
  return { tier, promptId, modelFamily, modelId, temperature, maxOutputTokens, promptCache };
}

export function selectRoute(task: TaskName): RouteDecision {
  const spec = ROUTE_TABLE[task];
  return { task, ...spec };
}
