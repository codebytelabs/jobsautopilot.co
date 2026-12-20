import {
  DEFAULT_ANSWER_VAULT,
  type AnswerVault,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '@ja/core/types';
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

export function applyImportedJobState(
  p: AutopilotWorkspaceState,
  input: CustomJobImportInput,
  built: PortalJob,
): AutopilotWorkspaceState {
  const existing = findDuplicatePortalJob(p.jobs, input);
  if (!existing) return { ...p, jobs: [built, ...p.jobs] };
  const merged = mergeImportedJobIntoExisting(existing, built);
  return { ...p, jobs: p.jobs.map((j) => (j.id === existing.id ? merged : j)) };
}
