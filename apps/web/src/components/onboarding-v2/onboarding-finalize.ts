import type { AnswerVault, AutopilotWorkspaceState, BaseCvProfile, ProfileLoop } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import type { OnboardingCompletionPayload } from '../../lib/autopilot/autopilot-provider';
import {
  FREE_LOOP_LIMIT,
  syncDefaultLoopFromCv,
  synthesizeManualBaseCv,
  type DirtyFieldKey,
  type OnboardingDraft,
} from './onboarding-draft';

function buildDirtyLoopPatch(d: OnboardingDraft, dirty: ReadonlySet<DirtyFieldKey>): Partial<ProfileLoop> {
  return {
    ...(dirty.has('countries') ? { targetCountries: d.countries } : {}),
    ...(dirty.has('workModes') ? { workModes: d.workModes } : {}),
    ...(dirty.has('minSalaryUsd') || dirty.has('salaryInput') ? { minSalaryUsd: d.minSalaryUsd } : {}),
    ...(dirty.has('currencyCode') ? { currency: d.currencyCode } : {}),
    ...(dirty.has('visaSponsorshipNeeded') ? { visaSponsorshipNeeded: d.visaSponsorshipNeeded } : {}),
    ...(dirty.has('autonomyMode') ? { autopilotMode: d.autonomyMode } : {}),
  };
}

function buildEditedLoops(
  state: AutopilotWorkspaceState,
  d: OnboardingDraft,
  finalBaseCv: BaseCvProfile,
  dirty: ReadonlySet<DirtyFieldKey>,
): ProfileLoop[] {
  const sourceLoops = dirty.has('loops') ? d.loops : state.loops;
  const patch = buildDirtyLoopPatch(d, dirty);
  const hasLoopPatch = Object.keys(patch).length > 0;
  const patched = hasLoopPatch ? sourceLoops.map((loop) => ({ ...loop, ...patch })) : sourceLoops.map((loop) => ({ ...loop }));
  return dirty.has('baseCv') ? syncDefaultLoopFromCv(patched, finalBaseCv) : patched;
}

function buildMergedAnswerVault(
  state: AutopilotWorkspaceState,
  d: OnboardingDraft,
  dirty: ReadonlySet<DirtyFieldKey>,
  isConfigured: boolean,
): Partial<AnswerVault> {
  const base = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  if (!isConfigured) {
    return {
      ...base,
      workAuthorizationSummary: d.workAuthorizationSummary.trim(),
      requireSponsorshipDefault: d.visaSponsorshipNeeded,
      noticePeriodLabel: d.noticePeriod.trim(),
      compensationExpectation: d.minSalaryUsd > 0 ? `${d.currencyCode} ${d.minSalaryUsd.toLocaleString('en-US')}` : base.compensationExpectation,
    };
  }
  const compDirty = dirty.has('minSalaryUsd') || dirty.has('salaryInput') || dirty.has('currencyCode');
  return {
    ...base,
    ...(dirty.has('workAuthorizationSummary') ? { workAuthorizationSummary: d.workAuthorizationSummary.trim() } : {}),
    ...(dirty.has('visaSponsorshipNeeded') ? { requireSponsorshipDefault: d.visaSponsorshipNeeded } : {}),
    ...(dirty.has('noticePeriod') ? { noticePeriodLabel: d.noticePeriod.trim() } : {}),
    ...(compDirty && d.minSalaryUsd > 0 ? { compensationExpectation: `${d.currencyCode} ${d.minSalaryUsd.toLocaleString('en-US')}` } : {}),
  };
}

export function buildOnboardingCompletionPayload(
  state: AutopilotWorkspaceState,
  d: OnboardingDraft,
  dirty: ReadonlySet<DirtyFieldKey>,
  isConfigured: boolean,
  openEndedPrompt?: string,
): OnboardingCompletionPayload {
  const cvDirty = !isConfigured || dirty.has('baseCv') || dirty.has('skillsDraft') || dirty.has('achievement');
  const finalBaseCv = cvDirty ? synthesizeManualBaseCv(d.baseCv, d.skillsDraft, d.achievement) : state.baseCv;
  const loops = isConfigured
    ? buildEditedLoops(state, d, finalBaseCv, dirty)
    : syncDefaultLoopFromCv(d.loops, finalBaseCv).slice(0, FREE_LOOP_LIMIT).map((loop) => ({
        ...loop,
        targetCountries: d.countries,
        workModes: d.workModes,
        minSalaryUsd: d.minSalaryUsd,
        currency: d.currencyCode,
        visaSponsorshipNeeded: d.visaSponsorshipNeeded,
        autopilotMode: d.autonomyMode,
      }));
  const answerVault = buildMergedAnswerVault(state, d, dirty, isConfigured);
  const settings = isConfigured
    ? {
        ...(dirty.has('autonomyMode')
          ? { masterAutopilotEnabled: d.autonomyMode !== 'copilot', holdDreamRolesForReview: d.autonomyMode === 'dream_review' }
          : {}),
        ...(dirty.has('visaSponsorshipNeeded') ? { preferVisaSponsors: d.visaSponsorshipNeeded } : {}),
        onboardingCompleted: true,
        ...(openEndedPrompt ? { openEndedPrompt } : {}),
      }
    : {
        masterAutopilotEnabled: d.autonomyMode !== 'copilot',
        holdDreamRolesForReview: d.autonomyMode === 'dream_review',
        preferVisaSponsors: d.visaSponsorshipNeeded,
        onboardingCompleted: true,
        openEndedPrompt,
      };
  return { baseCv: finalBaseCv, loops, settings, answerVault };
}
