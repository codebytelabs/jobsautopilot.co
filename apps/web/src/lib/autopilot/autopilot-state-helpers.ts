import {
  DEFAULT_ANSWER_VAULT,
  type AnswerVault,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '@ja/core/types';
import { getPlan } from '../billing/plans';
import { checkWorkspaceQuotaTransition, type QuotaCheckSnapshot, type QuotaTransitionResult } from '../billing/quota-guard';
import { getSourceTrustRank } from '../jobs/posting-evidence';
import { findDuplicatePortalJob, type CustomJobImportInput } from './engine-runner';
import { isExactSeedBaseCv } from './workspace-migration';

export interface OnboardingCompletionPayload {
  baseCv: BaseCvProfile;
  loops: ProfileLoop[];
  settings: Partial<AutopilotGlobalSettings>;
  answerVault?: Partial<AnswerVault> | undefined;
  currencyCode?: string | undefined;
  minSalaryUsd?: number | undefined;
  workAuthorizationSummary?: string | undefined;
  noticePeriod?: string | undefined;
}

export function mergeBaseCvUpdate(
  p: AutopilotWorkspaceState,
  patch: Partial<BaseCvProfile>,
): AutopilotWorkspaceState {
  const replacing =
    isExactSeedBaseCv(p.baseCv) &&
    typeof patch.fullName === 'string' &&
    patch.fullName.trim().length > 0 &&
    patch.fullName.trim() !== p.baseCv.fullName;
  return {
    ...p,
    baseCv: { ...p.baseCv, ...patch, updatedAt: new Date().toISOString() },
    ...(replacing
      ? { applications: [], activityFeed: [], settings: { ...p.settings, onboardingCompleted: true } }
      : {}),
  };
}

export function appendSkillToBaseCv(baseCv: BaseCvProfile, skill: string): BaseCvProfile {
  const skills = baseCv.skills.some((s) => s.toLowerCase() === skill.toLowerCase())
    ? baseCv.skills
    : [...baseCv.skills, skill];
  if (!baseCv.v2) return { ...baseCv, skills, updatedAt: new Date().toISOString() };
  const cats = baseCv.v2.skillCategories;
  const hasV2 = cats.some((c) => c.items.some((i) => i.toLowerCase() === skill.toLowerCase()));
  const nextCats = hasV2
    ? cats
    : cats.length > 0
      ? cats.map((c, idx) => (idx === 0 ? { ...c, items: [...c.items, skill] } : c))
      : [{ id: 'skills_core', category: 'Core Skills', items: [skill] }];
  return { ...baseCv, skills, updatedAt: new Date().toISOString(), v2: { ...baseCv.v2, skillCategories: nextCats } };
}

export function mergeImportedJobIntoExisting(existing: PortalJob, built: PortalJob): PortalJob {
  const existingRank = getSourceTrustRank(existing.posting?.sourceKind);
  const incomingRank = getSourceTrustRank(built.posting?.sourceKind);
  // Prefer trusted official facts; never overwrite them with pasted text.
  if (existing.posting && existingRank > incomingRank) {
    return existing;
  }
  const mergedSkills = Array.from(new Set([...built.requiredSkills, ...existing.requiredSkills])).slice(0, 12);
  return {
    ...existing,
    location: built.location || existing.location,
    countryCode: built.countryCode !== 'WW' ? built.countryCode : existing.countryCode,
    sourceUrl: existing.sourceUrl || built.sourceUrl,
    descriptionSummary: built.descriptionSummary.length >= existing.descriptionSummary.length
      ? built.descriptionSummary
      : existing.descriptionSummary,
    requiredSkills: built.requiredSkills.length > 0 ? mergedSkills : existing.requiredSkills,
    directAutoApplySupported: false,
    matchScore: built.matchScore,
    matchReasons: built.matchReasons,
    matchedLoopId: existing.matchedLoopId || built.matchedLoopId,
    ...(built.posting && incomingRank >= existingRank ? { posting: built.posting } : {}),
  };
}

function formatExactComp(currency?: string, amount?: number): string {
  return currency && typeof amount === 'number' && Number.isFinite(amount) && amount > 0
    ? `${currency.trim().toUpperCase()} ${Math.round(amount).toLocaleString('en-US')}`
    : '';
}

export function applyOnboardingState(
  p: AutopilotWorkspaceState,
  payload: OnboardingCompletionPayload,
): AutopilotWorkspaceState {
  const replacing = isExactSeedBaseCv(p.baseCv) && payload.baseCv.fullName !== p.baseCv.fullName;
  const base = (replacing ? DEFAULT_ANSWER_VAULT : p.answerVault) ?? DEFAULT_ANSWER_VAULT;
  const primary = payload.loops.find((l) => l.isActive) ?? payload.loops[0];
  const comp = formatExactComp(payload.currencyCode ?? primary?.currency, payload.minSalaryUsd ?? primary?.minSalaryUsd);
  const answerVault: AnswerVault = {
    ...base,
    ...payload.answerVault,
    workAuthorizationSummary: payload.answerVault?.workAuthorizationSummary ?? payload.workAuthorizationSummary ?? base.workAuthorizationSummary,
    noticePeriodLabel: payload.answerVault?.noticePeriodLabel ?? payload.noticePeriod ?? base.noticePeriodLabel,
    compensationExpectation: payload.answerVault?.compensationExpectation ?? (comp || base.compensationExpectation),
    linkedinUrl: payload.answerVault?.linkedinUrl ?? (payload.baseCv.linkedinUrl || base.linkedinUrl),
    githubUrl: payload.answerVault?.githubUrl ?? (payload.baseCv.githubUrl || base.githubUrl),
    portfolioUrl: payload.answerVault?.portfolioUrl ?? (payload.baseCv.portfolioUrl || base.portfolioUrl),
  };
  const preferredArchetype = payload.settings.preferredArchetype ?? p.settings.preferredArchetype;
  return {
    ...p,
    baseCv: payload.baseCv,
    loops: payload.loops.length > 0 ? payload.loops : p.loops,
    answerVault,
    ...(replacing ? { applications: [], activityFeed: [] } : {}),
    settings: {
      ...p.settings,
      ...payload.settings,
      ...(preferredArchetype ? { preferredArchetype } : {}),
      onboardingCompleted: true,
    },
  };
}

export function countMatchedJobsForLoop(jobs: readonly PortalJob[], loopId: string): number {
  return jobs.filter((job) => job.matchedLoopId === loopId).length;
}

export function syncLoopMatchedCounts(state: AutopilotWorkspaceState): AutopilotWorkspaceState {
  return {
    ...state,
    loops: state.loops.map((loop) => ({
      ...loop,
      stats: { ...loop.stats, matchedCount: countMatchedJobsForLoop(state.jobs, loop.id) },
    })),
  };
}

export function applyImportedJobState(
  p: AutopilotWorkspaceState,
  input: CustomJobImportInput,
  built: PortalJob,
): AutopilotWorkspaceState {
  const existing = findDuplicatePortalJob(p.jobs, input);
  const jobs = !existing
    ? [built, ...p.jobs]
    : p.jobs.map((j) => (j.id === existing.id ? mergeImportedJobIntoExisting(existing, built) : j));
  return syncLoopMatchedCounts({ ...p, jobs });
}

type QuotaDenial = Extract<QuotaTransitionResult, { allowed: false }>;

export function createFreeQuotaSnapshot(): QuotaCheckSnapshot {
  const free = getPlan('aim_free');
  return { planId: 'aim_free', roleProfilesLimit: free.roleProfilesLimit, activeLoopsLimit: free.activeLoopsLimit, trialStartedAt: null, trialEndsAt: null };
}

function projectQuota(s: AutopilotWorkspaceState) {
  return { loops: s.loops.map((l) => ({ id: l.id, isActive: l.isActive })), masterAutopilotEnabled: s.settings.masterAutopilotEnabled };
}

function resolveCurrentQuotaUsed(before: AutopilotWorkspaceState, denial: QuotaDenial): number {
  if (denial.code === 'ROLE_PROFILE_LIMIT_EXCEEDED') return before.loops.length;
  if (denial.code === 'ACTIVE_LOOP_LIMIT_EXCEEDED') return before.loops.filter((l) => l.isActive).length;
  return denial.used;
}

function dispatchQuotaBlocked(denial: QuotaDenial, used: number, sourceAction: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { error: denial.code, used, limit: denial.limit, sourceAction } }));
}

export function checkAndNotifyQuota(
  before: AutopilotWorkspaceState,
  after: AutopilotWorkspaceState,
  snapshot: QuotaCheckSnapshot,
  sourceAction: string,
  setBanner?: (m: string | null) => void,
): boolean {
  const res = checkWorkspaceQuotaTransition({ before: projectQuota(before), after: projectQuota(after), snapshot });
  if (res.allowed) return true;
  dispatchQuotaBlocked(res, resolveCurrentQuotaUsed(before, res), sourceAction);
  setBanner?.(res.message);
  return false;
}

export function removeLoopFromState(
  state: AutopilotWorkspaceState,
  loopId: string,
): AutopilotWorkspaceState {
  if (!state.loops.some((l) => l.id === loopId)) return state;
  const remaining = state.loops.filter((l) => l.id !== loopId);
  if (remaining.length === 0) return { ...state, loops: remaining };
  const fallbackLoopId = remaining[0]!.id;
  const jobs = state.jobs.map((job) =>
    job.matchedLoopId === loopId ? { ...job, matchedLoopId: fallbackLoopId } : job,
  );
  return syncLoopMatchedCounts({ ...state, loops: remaining, jobs });
}

export function clampOnboardingLoops(loops: ProfileLoop[], snapshot: QuotaCheckSnapshot): ProfileLoop[] {
  let activeUsed = 0;
  return loops.slice(0, Math.max(0, snapshot.roleProfilesLimit)).map((loop) => {
    if (!loop.isActive) return loop;
    if (activeUsed < snapshot.activeLoopsLimit) { activeUsed += 1; return loop; }
    return { ...loop, isActive: false };
  });
}
