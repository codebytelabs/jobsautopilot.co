import type { ProfileLoop, StretchMode } from '@ja/core/types';
import type { DirtyFieldKey, OnboardingDraft } from './onboarding-draft';

export function createCustomLoop(
  name: string,
  roleTitle: string,
  stretchMode: StretchMode,
  d: OnboardingDraft,
  isActive: boolean,
): ProfileLoop {
  return {
    id: `loop-custom-${Date.now().toString(36)}`,
    name,
    roleTitles: [roleTitle],
    targetCountries: d.countries.length > 0 ? d.countries : ['WORLDWIDE_REMOTE'],
    workModes: d.workModes.length > 0 ? d.workModes : ['remote'],
    minSalaryUsd: d.minSalaryUsd,
    currency: d.currencyCode,
    stretchMode,
    autopilotMode: d.autonomyMode,
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: d.visaSponsorshipNeeded,
    isActive,
    highlightedSkills: d.baseCv.skills.slice(0, 5),
    accentAngle: d.baseCv.skills.slice(0, 3).join(', '),
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

export function clampActive(loops: ProfileLoop[], maxActive: number): ProfileLoop[] {
  let used = 0;
  return loops.map((l) => (!l.isActive ? l : used < maxActive ? ((used += 1), l) : { ...l, isActive: false }));
}

export function emitOnboardingQuotaBlocked(
  error: 'ROLE_PROFILE_LIMIT_EXCEEDED' | 'ACTIVE_LOOP_LIMIT_EXCEEDED',
  used: number,
  limit: number,
): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { error, used, limit, sourceAction: 'onboarding_wizard' } }));
  }
}

export function mergeDirtyKeys(
  existing: readonly DirtyFieldKey[] | undefined,
  added: readonly DirtyFieldKey[],
): DirtyFieldKey[] {
  return Array.from(new Set([...(existing ?? []), ...added]));
}
