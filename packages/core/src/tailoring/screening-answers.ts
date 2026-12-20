import type { BaseCvProfile, PortalJob, ProfileLoop, ScreeningQaItem } from '../types/autopilot';
import { CountryWorkAuthAttestationSchema, type AnswerVault } from '../types/studio-v3';

export type ScreeningDraftKind = 'qa-role-fit' | 'qa-salary' | 'qa-visa' | 'qa-notice';

interface PostingSalaryEvidence {
  readonly min: number;
  readonly max?: number | undefined;
  readonly currency: string;
  readonly period: 'hour' | 'month' | 'year';
  readonly source: 'employer' | 'user_pasted';
}

interface PostingEvidence {
  readonly workMode?: 'onsite' | 'hybrid' | 'remote' | 'unknown' | undefined;
  readonly countryCodes?: readonly string[] | undefined;
  readonly remoteEligibility?: {
    readonly kind?: 'worldwide' | 'restricted' | 'unknown' | undefined;
    readonly countryCodes?: readonly string[] | undefined;
  } | undefined;
  readonly sponsorship?: 'offered' | 'not_offered' | 'unknown' | undefined;
  readonly salary?: PostingSalaryEvidence | null | undefined;
}

export interface ResolvedJobJurisdiction {
  readonly workMode: 'onsite' | 'hybrid' | 'remote' | 'unknown';
  readonly evidencedCountries: readonly string[];
  readonly resolvedCountry: string | null;
  readonly reason: 'single_evidenced' | 'explicit_selection' | 'multi_country' | 'remote_unselected' | 'unknown_country' | 'selection_mismatch';
  readonly scope: string;
  readonly sponsorship: 'offered' | 'not_offered' | 'unknown';
  readonly salary: PostingSalaryEvidence | null;
}

export interface BuildScreeningAnswersInput {
  readonly baseCv: Pick<BaseCvProfile, 'headline' | 'skills'>;
  readonly loop?: ProfileLoop | undefined;
  readonly job: PortalJob;
  readonly vault?: AnswerVault | undefined;
  readonly selectedCountryCode?: string | undefined;
  readonly headline?: string | undefined;
  readonly accentAngle?: string | undefined;
  readonly verifiedFocus?: readonly string[] | undefined;
  readonly topFactLabel?: string | undefined;
}

const ISO2_RE = /^[A-Z]{2}$/;
const NEEDS_ANSWER_PREFIX = 'Needs your answer';

function normalizeIso2(value: string | undefined | null): string | null {
  if (!value) return null;
  const upper = value.trim().toUpperCase();
  return ISO2_RE.test(upper) ? upper : null;
}

function uniqueIso2(codes: readonly string[] | undefined): string[] {
  if (!codes) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of codes) {
    const iso = normalizeIso2(raw);
    if (iso && !seen.has(iso)) {
      seen.add(iso);
      result.push(iso);
    }
  }
  return result.sort();
}

function extractPostingEvidence(job: PortalJob): PostingEvidence {
  return (job as PortalJob & { readonly posting?: PostingEvidence }).posting ?? {};
}

function isValidIsoTimestamp(value: string | undefined): boolean {
  return Boolean(value && value.trim() && !Number.isNaN(Date.parse(value)));
}

export function buildScreeningDraftId(kind: ScreeningDraftKind, jobId: string, scope: string): string {
  return `${kind}::${jobId}::${scope}`;
}

export function isLegacyOrStaleScreeningDraft(
  item: ScreeningQaItem,
  expectedJobId: string,
  expectedScope?: string,
): boolean {
  const parts = item.id.split('::');
  if (parts.length !== 3) return true;
  if (parts[1] !== expectedJobId) return true;
  return expectedScope !== undefined && parts[2] !== expectedScope;
}

export function hasStaleScreeningDrafts(
  items: readonly ScreeningQaItem[],
  expectedJobId: string,
  expectedScope?: string,
): boolean {
  return items.length === 0 || items.some((item) => isLegacyOrStaleScreeningDraft(item, expectedJobId, expectedScope));
}

function resolveRemoteOrUnknown(
  workMode: 'remote' | 'unknown',
  evidencedCountries: readonly string[],
  selected: string | null,
): Pick<ResolvedJobJurisdiction, 'resolvedCountry' | 'reason' | 'scope'> {
  if (!selected) {
    return { resolvedCountry: null, reason: workMode === 'remote' ? 'remote_unselected' : 'unknown_country', scope: `${workMode}:unselected` };
  }
  if (evidencedCountries.length > 0 && !evidencedCountries.includes(selected)) {
    return { resolvedCountry: null, reason: 'selection_mismatch', scope: `${workMode}:mismatch:${selected}` };
  }
  return { resolvedCountry: selected, reason: 'explicit_selection', scope: `${workMode}:selected:${selected}` };
}

function resolveInPerson(
  workMode: 'onsite' | 'hybrid',
  evidencedCountries: readonly string[],
  selected: string | null,
): Pick<ResolvedJobJurisdiction, 'resolvedCountry' | 'reason' | 'scope'> {
  if (evidencedCountries.length === 1) {
    const only = evidencedCountries[0]!;
    return selected && selected !== only
      ? { resolvedCountry: null, reason: 'selection_mismatch', scope: `${workMode}:mismatch:${selected}` }
      : { resolvedCountry: only, reason: 'single_evidenced', scope: `${workMode}:${only}` };
  }
  if (evidencedCountries.length > 1) {
    if (selected && evidencedCountries.includes(selected)) {
      return { resolvedCountry: selected, reason: 'explicit_selection', scope: `${workMode}:selected:${selected}` };
    }
    return { resolvedCountry: null, reason: selected ? 'selection_mismatch' : 'multi_country', scope: `multi:${evidencedCountries.join(',')}` };
  }
  return selected
    ? { resolvedCountry: selected, reason: 'explicit_selection', scope: `${workMode}:selected:${selected}` }
    : { resolvedCountry: null, reason: 'unknown_country', scope: `${workMode}:unknown` };
}

export function resolveJobJurisdiction(job: PortalJob, selectedCountryCode?: string): ResolvedJobJurisdiction {
  const posting = extractPostingEvidence(job);
  const workMode: ResolvedJobJurisdiction['workMode'] = posting.workMode ?? job.workMode ?? 'unknown';
  const sponsorship: ResolvedJobJurisdiction['sponsorship'] = posting.sponsorship ?? 'unknown';
  const salary = posting.salary ?? null;
  const baseCountries = posting.countryCodes !== undefined ? uniqueIso2(posting.countryCodes) : uniqueIso2([job.countryCode]);
  const remoteEligible = posting.remoteEligibility?.kind === 'restricted' ? uniqueIso2(posting.remoteEligibility.countryCodes) : [];
  const evidencedCountries = workMode === 'remote' && posting.remoteEligibility
    ? (posting.remoteEligibility.kind === 'restricted' ? remoteEligible : [])
    : baseCountries;
  const selected = normalizeIso2(selectedCountryCode);
  const resolved = workMode === 'remote' || workMode === 'unknown'
    ? resolveRemoteOrUnknown(workMode, evidencedCountries, selected)
    : resolveInPerson(workMode, evidencedCountries, selected);
  return { workMode, evidencedCountries, sponsorship, salary, ...resolved };
}

export function resolveScreeningScope(job: PortalJob, selectedCountryCode?: string): string {
  return resolveJobJurisdiction(job, selectedCountryCode).scope;
}

function buildWorkAuthQa(job: PortalJob, vault: AnswerVault | undefined, jurisdiction: ResolvedJobJurisdiction): ScreeningQaItem {
  const id = buildScreeningDraftId('qa-visa', job.id, jurisdiction.scope);
  const question = `Will you require visa sponsorship for ${jurisdiction.resolvedCountry ?? (job.location.trim() || 'this role')}?`;
  if (!jurisdiction.resolvedCountry) {
    const detail = jurisdiction.reason === 'multi_country'
      ? `this posting covers multiple countries (${jurisdiction.evidencedCountries.join(', ')})`
      : jurisdiction.reason === 'selection_mismatch'
        ? 'the selected country conflicts with the posting location'
        : jurisdiction.reason === 'remote_unselected'
          ? 'select the work country for this remote role'
          : 'select the work country for this role';
    return { id, question, answer: `${NEEDS_ANSWER_PREFIX} — ${detail} before drafting work authorization details.`, needsHumanInput: true };
  }

  const country = jurisdiction.resolvedCountry;
  const parsed = CountryWorkAuthAttestationSchema.safeParse(vault?.workAuthByCountry?.[country]);
  if (!parsed.success || !isValidIsoTimestamp(parsed.data.attestedAt)) {
    return { id, question, answer: `${NEEDS_ANSWER_PREFIX} — add your work authorization attestation for ${country} in Answer Vault.`, needsHumanInput: true };
  }
  const { authorizedNow, needsSponsorship, attestedAt } = parsed.data;
  if (authorizedNow === null || needsSponsorship === null) {
    return { id, question, answer: `${NEEDS_ANSWER_PREFIX} — complete both work authorization and sponsorship fields for ${country} in Answer Vault.`, needsHumanInput: true };
  }
  const authText = authorizedNow ? `authorized to work in ${country}` : `not currently authorized to work in ${country}`;
  const sponsorText = needsSponsorship ? `requires sponsorship in ${country}` : `does not require sponsorship in ${country}`;
  const employerNote = needsSponsorship && jurisdiction.sponsorship === 'not_offered'
    ? ' Note: posting states sponsorship is not offered.'
    : needsSponsorship && jurisdiction.sponsorship === 'offered'
      ? ' Note: posting states sponsorship is offered.'
      : '';
  return {
    id, question,
    answer: `Draft from your ${country} attestation (${attestedAt.slice(0, 10)}): ${authText}; ${sponsorText}.${employerNote} Review before submitting.`,
    needsHumanInput: true,
  };
}

function buildCompensationQa(
  job: PortalJob,
  loop: ProfileLoop | undefined,
  vault: AnswerVault | undefined,
  jurisdiction: ResolvedJobJurisdiction,
): ScreeningQaItem {
  const id = buildScreeningDraftId('qa-salary', job.id, jurisdiction.scope);
  const vaultText = vault?.compensationExpectation.trim() ?? '';
  const currency = (vault?.compensationCurrency?.trim().toUpperCase() || loop?.currency || 'USD').toUpperCase();
  const period = vault?.compensationPeriod ?? 'year';
  const postingSalary = jurisdiction.salary;

  if (vaultText) {
    const hasCurrency = /\b[A-Z]{3}\b|[$£€¥]/.test(vaultText);
    const hasPeriod = /\b(hour|hr|month|mo|year|yr|annual)/i.test(vaultText);
    const formatted = `${hasCurrency ? '' : `${currency} `}${vaultText}${hasPeriod ? '' : `/${period}`}`;
    const comparable = postingSalary !== null && postingSalary.source === 'employer' && postingSalary.currency.toUpperCase() === currency && postingSalary.period === period;
    const mismatch = postingSalary !== null && (postingSalary.currency.toUpperCase() !== currency || postingSalary.period !== period);
    const note = mismatch
      ? ` Posting lists ${postingSalary.currency}/${postingSalary.period}; confirm comparability before submitting.`
      : !comparable ? ' Confirm against the employer pay range and period.' : '';
    return { id, question: `What are your compensation expectations (${currency})?`, answer: `Expecting ${formatted}.${note}`, needsHumanInput: !comparable };
  }

  if (loop && loop.minSalaryUsd > 0) {
    const loopCurrency = loop.currency.toUpperCase();
    const question = `What are your compensation expectations (${loopCurrency})?`;
    const amountLabel = `${loopCurrency} ${loop.minSalaryUsd.toLocaleString('en-US')}/${period}`;
    const mismatch = postingSalary !== null && (postingSalary.currency.toUpperCase() !== loopCurrency || postingSalary.period !== period);
    const comparable = postingSalary !== null && postingSalary.source === 'employer' && postingSalary.currency.toUpperCase() === loopCurrency && postingSalary.period === period;
    if (mismatch) {
      return { id, question, answer: `Targeting ${amountLabel}. Posting lists ${postingSalary.currency}/${postingSalary.period}; confirm comparability before submitting.`, needsHumanInput: true };
    }
    if (comparable && postingSalary.max !== undefined && loop.minSalaryUsd >= postingSalary.min && loop.minSalaryUsd <= postingSalary.max) {
      return { id, question, answer: `Targeting ${amountLabel} (within employer range ${postingSalary.currency} ${postingSalary.min.toLocaleString('en-US')}–${postingSalary.max.toLocaleString('en-US')}/${period}).`, needsHumanInput: false };
    }
    return { id, question, answer: `Targeting ${amountLabel}. Confirm against the employer pay range and period.`, needsHumanInput: true };
  }

  return { id, question: `What are your compensation expectations (${currency})?`, answer: `${NEEDS_ANSWER_PREFIX} — add your compensation expectation (with currency and period) in Answer Vault.`, needsHumanInput: true };
}

function buildNoticePeriodQa(job: PortalJob, vault: AnswerVault | undefined, jurisdiction: ResolvedJobJurisdiction): ScreeningQaItem {
  const id = buildScreeningDraftId('qa-notice', job.id, jurisdiction.scope);
  const question = 'What is your notice period or earliest availability?';
  const notice = vault?.noticePeriodLabel.trim() ?? '';
  return notice
    ? { id, question, answer: notice, needsHumanInput: false }
    : { id, question, answer: `${NEEDS_ANSWER_PREFIX} — add your notice period in Answer Vault.`, needsHumanInput: true };
}

function buildRoleFitQa(input: BuildScreeningAnswersInput, jurisdiction: ResolvedJobJurisdiction): ScreeningQaItem {
  const headline = (input.headline ?? input.baseCv.headline).trim();
  const focus = input.verifiedFocus && input.verifiedFocus.length > 0 ? input.verifiedFocus.slice(0, 3) : input.baseCv.skills.slice(0, 3);
  const skillsText = focus.join(', ') || headline;
  const accent = input.accentAngle?.trim() ?? '';
  const fact = input.topFactLabel?.trim() ?? '';
  return {
    id: buildScreeningDraftId('qa-role-fit', input.job.id, jurisdiction.scope),
    question: `Why are you a strong fit for ${input.job.title} at ${input.job.company}?`,
    answer: `${headline}${accent ? ` focused on ${accent}` : ''} with verified ${skillsText} experience${fact ? ` (${fact})` : ''}.`,
    needsHumanInput: false,
  };
}

export function buildScreeningAnswers(input: BuildScreeningAnswersInput): ScreeningQaItem[] {
  const jurisdiction = resolveJobJurisdiction(input.job, input.selectedCountryCode);
  return [
    buildRoleFitQa(input, jurisdiction),
    buildCompensationQa(input.job, input.loop, input.vault, jurisdiction),
    buildWorkAuthQa(input.job, input.vault, jurisdiction),
    buildNoticePeriodQa(input.job, input.vault, jurisdiction),
  ];
}
