import {
  upgradeBaseCvToV2,
  type AutopilotMode,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type CountryWorkAuthAttestation,
  type ProfileLoop,
  type WorkArrangement,
} from '@ja/core/types';
import { EMPTY_BASE_CV } from '../../lib/autopilot/seed-state';

export const ONBOARDING_DRAFT_KEY = 'ja_onboarding_draft_v1';
export const FREE_LOOP_LIMIT = 2;
export const FREE_ACTIVE_LOOP_LIMIT = 1;
export const DEFAULT_SALARY_AMOUNT = 150000;
const DEFAULT_LOOP_ID = 'loop-primary-default';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO2_RE = /^[A-Z]{2}$/;

export function filterAttestableIso2Countries(selected: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of selected) {
    const code = raw.trim().toUpperCase();
    if (ISO2_RE.test(code) && !seen.has(code)) { seen.add(code); out.push(code); }
  }
  return out;
}

export type DirtyFieldKey =
  | 'baseCv'
  | 'skillsDraft'
  | 'achievement'
  | 'loops'
  | 'countries'
  | 'currencyCode'
  | 'workModes'
  | 'minSalaryUsd'
  | 'salaryInput'
  | 'visaSponsorshipNeeded'
  | 'noticePeriod'
  | 'workAuthorizationSummary'
  | 'workAuthByCountry'
  | 'autonomyMode';

export interface Step1ValidationErrors {
  fullName?: string;
  email?: string;
}

export interface OnboardingDraft {
  step: number;
  baseCv: BaseCvProfile;
  skillsDraft: string;
  achievement: string;
  loops: ProfileLoop[];
  countries: string[];
  currencyCode: string;
  workModes: WorkArrangement[];
  minSalaryUsd: number;
  salaryInput: string;
  visaSponsorshipNeeded: boolean;
  noticePeriod: string;
  workAuthorizationSummary: string;
  workAuthByCountry?: Record<string, CountryWorkAuthAttestation>;
  autonomyMode: AutopilotMode;
  workspaceSignature?: string;
  dirtyFields?: DirtyFieldKey[];
}

export function computeWorkspaceSignature(state: AutopilotWorkspaceState): string {
  const loopPart = state.loops
    .map((l) => `${l.id}:${l.isActive ? 1 : 0}:${l.minSalaryUsd}:${l.currency}:${l.targetCountries.join(',')}:${l.workModes.join(',')}`)
    .join(';');
  const vault = state.answerVault;
  const authKeys = Object.keys(vault?.workAuthByCountry ?? {}).sort().join(',');
  const vaultPart = `${vault?.noticePeriodLabel ?? ''}|${vault?.workAuthorizationSummary ?? ''}|${vault?.compensationExpectation ?? ''}|${authKeys}`;
  return [
    state.workspaceKind ?? 'pilot',
    state.baseCv.updatedAt,
    state.baseCv.fullName,
    state.baseCv.email ?? '',
    loopPart,
    vaultPart,
  ].join('::');
}

export function buildCleanDefaultLoop(
  baseCv: BaseCvProfile,
  overrides?: Partial<Pick<ProfileLoop, 'targetCountries' | 'workModes' | 'minSalaryUsd' | 'currency' | 'visaSponsorshipNeeded' | 'autopilotMode'>>,
): ProfileLoop {
  const role = baseCv.headline.trim() || 'Target Role';
  return {
    id: DEFAULT_LOOP_ID,
    name: role,
    roleTitles: [role],
    targetCountries: overrides?.targetCountries ?? ['US', 'GB', 'SG', 'WORLDWIDE_REMOTE'],
    workModes: overrides?.workModes ?? ['remote', 'hybrid'],
    minSalaryUsd: overrides?.minSalaryUsd ?? DEFAULT_SALARY_AMOUNT,
    currency: overrides?.currency ?? 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: overrides?.autopilotMode ?? 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: overrides?.visaSponsorshipNeeded ?? true,
    isActive: true,
    highlightedSkills: baseCv.skills.slice(0, 5),
    accentAngle: `Tailored ${role} narrative grounded in verified Base CV facts`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

export function syncDefaultLoopFromCv(loops: ProfileLoop[], baseCv: BaseCvProfile): ProfileLoop[] {
  const role = baseCv.headline.trim();
  return loops.map((loop) => {
    if (loop.id !== DEFAULT_LOOP_ID) return loop;
    return {
      ...loop,
      ...(role ? { name: role, roleTitles: [role], accentAngle: `Tailored ${role} narrative grounded in verified Base CV facts` } : {}),
      highlightedSkills: baseCv.skills.length > 0 ? baseCv.skills.slice(0, 5) : loop.highlightedSkills,
    };
  });
}

export function parseSkillsInput(raw: string): string[] {
  return raw.split(',').map((item) => item.trim()).filter(Boolean);
}

function buildSynthesizedBullets(headline: string, skills: string[], achievement: string): string[] {
  if (achievement) return [achievement];
  if (skills.length > 0) return [`Applied ${skills.slice(0, 5).join(', ')} in ${headline || 'target roles'}.`];
  return [`Delivered work in ${headline || 'target roles'}.`];
}

export function synthesizeManualBaseCv(
  baseCv: BaseCvProfile,
  skillsDraft: string,
  achievementDraft: string,
): BaseCvProfile {
  const parsedSkills = parseSkillsInput(skillsDraft);
  const skills = parsedSkills.length > 0 ? parsedSkills : baseCv.skills;
  const cleanName = baseCv.fullName.trim();
  const cleanHeadline = baseCv.headline.trim();
  const cleanLocation = baseCv.location.trim();
  const cleanAchievement = achievementDraft.trim();
  const isManualSource = !baseCv.sourceFileName.trim() || baseCv.sourceFileName.endsWith('_manual_profile.txt');
  let experiences = [...baseCv.experiences];
  if (isManualSource && (cleanName || cleanHeadline || skills.length > 0 || cleanAchievement)) {
    experiences = [{
      id: experiences[0]?.id ?? 'exp-manual-1',
      roleTitle: cleanHeadline || 'Professional Experience',
      company: experiences[0]?.company ?? 'Self-Reported Experience',
      period: experiences[0]?.period ?? 'Current',
      location: cleanLocation || 'Not specified',
      bullets: buildSynthesizedBullets(cleanHeadline, skills, cleanAchievement),
    }, ...experiences.slice(1)];
  }
  const sourceFileName = baseCv.sourceFileName.trim() || (cleanName ? `${cleanName.replace(/\s+/g, '_')}_manual_profile.txt` : '');
  const nextCv: BaseCvProfile = { ...baseCv, skills, experiences, sourceFileName, updatedAt: new Date().toISOString() };
  return { ...nextCv, v2: upgradeBaseCvToV2(nextCv) };
}

export function isUploadedCvPresent(baseCv: BaseCvProfile): boolean {
  const src = baseCv.sourceFileName.trim();
  return baseCv.experiences.length > 0 && src.length > 0 && !src.endsWith('_manual_profile.txt');
}

export function validateStep1(baseCv: BaseCvProfile): Step1ValidationErrors {
  if (isUploadedCvPresent(baseCv)) return {};
  const errors: Step1ValidationErrors = {};
  if (!baseCv.fullName.trim()) errors.fullName = 'Full name is required to continue.';
  const emailTrim = (baseCv.email ?? '').trim();
  if (!emailTrim || !EMAIL_PATTERN.test(emailTrim)) errors.email = 'Enter a valid email address to continue.';
  return errors;
}

export function validateSalaryInput(raw: string): { valid: boolean; amount: number; error: string | null } {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!trimmed) return { valid: false, amount: 0, error: 'Compensation must be a positive number.' };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, amount: 0, error: 'Compensation must be a positive number.' };
  }
  return { valid: true, amount: Math.round(parsed), error: null };
}

export function createInitialDraft(): OnboardingDraft {
  return {
    step: 0,
    baseCv: EMPTY_BASE_CV,
    skillsDraft: '',
    achievement: '',
    loops: [buildCleanDefaultLoop(EMPTY_BASE_CV)],
    countries: ['US', 'GB', 'SG', 'WORLDWIDE_REMOTE'],
    currencyCode: 'USD',
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: DEFAULT_SALARY_AMOUNT,
    salaryInput: String(DEFAULT_SALARY_AMOUNT),
    visaSponsorshipNeeded: true,
    noticePeriod: '',
    workAuthorizationSummary: '',
    workAuthByCountry: {},
    autonomyMode: 'dream_review',
  };
}

function resolvePrimaryAutonomyMode(state: AutopilotWorkspaceState, primary?: ProfileLoop): AutopilotMode {
  if (primary) return primary.autopilotMode;
  if (!state.settings.masterAutopilotEnabled) return 'copilot';
  return state.settings.holdDreamRolesForReview ? 'dream_review' : 'full_autopilot';
}

export function createDraftFromWorkspace(state: AutopilotWorkspaceState): OnboardingDraft {
  const primary = state.loops.find((loop) => loop.isActive) ?? state.loops[0];
  const minSalaryUsd = primary?.minSalaryUsd ?? 0;
  return {
    step: 0,
    baseCv: state.baseCv,
    skillsDraft: state.baseCv.skills.join(', '),
    achievement: state.baseCv.experiences[0]?.bullets[0] ?? '',
    loops: state.loops.map((loop) => ({ ...loop })),
    countries: primary ? [...primary.targetCountries] : [],
    currencyCode: primary?.currency ?? 'USD',
    workModes: primary ? [...primary.workModes] : ['remote'],
    minSalaryUsd,
    salaryInput: minSalaryUsd > 0 ? String(minSalaryUsd) : '',
    visaSponsorshipNeeded: primary?.visaSponsorshipNeeded ?? state.answerVault?.requireSponsorshipDefault ?? state.settings.preferVisaSponsors,
    noticePeriod: state.answerVault?.noticePeriodLabel ?? '',
    workAuthorizationSummary: state.answerVault?.workAuthorizationSummary ?? '',
    workAuthByCountry: state.answerVault?.workAuthByCountry ? { ...state.answerVault.workAuthByCountry } : {},
    autonomyMode: resolvePrimaryAutonomyMode(state, primary),
    workspaceSignature: computeWorkspaceSignature(state),
    dirtyFields: [],
  };
}

export function readOnboardingDraft(expectedSignature?: string): OnboardingDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (expectedSignature !== undefined && parsed.workspaceSignature !== expectedSignature) {
      return null;
    }
    const fallback = createInitialDraft();
    return {
      ...fallback,
      ...parsed,
      baseCv: parsed.baseCv ? { ...EMPTY_BASE_CV, ...parsed.baseCv } : EMPTY_BASE_CV,
      loops: Array.isArray(parsed.loops) && parsed.loops.length > 0 ? parsed.loops : fallback.loops,
      step: typeof parsed.step === 'number' ? Math.max(0, Math.min(3, parsed.step)) : 0,
    };
  } catch {
    return null;
  }
}

export function writeOnboardingDraft(draft: OnboardingDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function clearOnboardingDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ONBOARDING_DRAFT_KEY);
  } catch {
    // Ignore storage errors.
  }
}
