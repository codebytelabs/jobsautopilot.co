import type { AnswerVault } from '../types/studio-v3';

export type EligibilityStatus = 'pass' | 'fail' | 'unverified' | 'not_applicable';

export interface EligibilityGateInput {
  jobText: string;
  jobCountryCode?: string | undefined;
  visaFriendlyFlag?: boolean | undefined;
  sponsorshipEvidence?: 'offered' | 'not_offered' | 'unknown' | undefined;
  candidateNeedsSponsorship: boolean;
  authorizedCountries?: readonly string[] | undefined;
  workAuthByCountry?: AnswerVault['workAuthByCountry'] | undefined;
  evidencedCountryCodes?: readonly string[] | undefined;
  jobWorkMode?: 'onsite' | 'hybrid' | 'remote' | 'unknown' | undefined;
}

export interface EligibilityGateResult {
  status: EligibilityStatus;
  label: string;
  quotedClause: string | null;
  highRiskSector: boolean;
  reason: string;
}

interface ClauseRule {
  category: string;
  pattern: RegExp;
}

const MAX_QUOTE_LENGTH = 180;

const HARD_FAIL_RULES: readonly ClauseRule[] = [
  {
    category: 'Citizenship required',
    pattern:
      /\b(must\s+be\s+(?:a|an)\s+(?:u\.?s\.?|united\s+states|uk|british|eu|european|australian|canadian|singapore(?:an)?)\s+citizen|citizenship\s+(?:is\s+)?required|citizens\s+only|(?:u\.?s\.?|uk|eu|australian|canadian|singapore(?:an)?)\s+citizens?\s+only)\b/i,
  },
  {
    category: 'Permanent residency required',
    pattern:
      /\b(permanent\s+resident(?:s|\s+only|\s+required)?|pr\s+(?:is\s+)?required|green\s+card\s+(?:is\s+)?required|green\s+card\s+holders?\s+only)\b/i,
  },
  {
    category: 'Security clearance required',
    pattern:
      /\b(security\s+clearance|ts\/sci|sc\s+clearance|dv\s+clearance|nv1|nv2|secret\s+clearance|top\s+secret\s+clearance|public\s+trust\s+clearance)\b/i,
  },
  {
    category: 'Explicit no-sponsorship clause',
    pattern:
      /\b(unable\s+to\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|will\s+not\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|won't\s+sponsor|cannot\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|can't\s+sponsor|do(?:es)?\s+not\s+(?:offer|provide)\s+(?:visa\s+)?sponsorship|without\s+(?:visa\s+)?sponsorship|no\s+(?:visa\s+)?sponsorship|not\s+eligible\s+for\s+(?:visa\s+)?sponsorship)\b/i,
  },
];

const VERIFIED_PASS_PATTERN =
  /\b(visa\s+sponsorship(?:\s+(?:is\s+)?(?:available|provided|offered|supported))?|we\s+(?:do\s+)?sponsor|international\s+applicants?\s+(?:are\s+)?welcome|relocation\s+and\s+visa|h-?1b\s+transfer|skilled\s+worker\s+visa|sponsor\s+(?:work\s+)?visas?)\b/i;

const HIGH_RISK_SECTOR_PATTERN =
  /\b(defence|defense|government|federal|banking|financial\s+services|telecom(?:munications)?|critical\s+infrastructure)\b/i;

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\r?\n+|;\s+/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 0);
}

function clampQuote(sentence: string): string {
  if (sentence.length <= MAX_QUOTE_LENGTH) return sentence;
  return `${sentence.slice(0, MAX_QUOTE_LENGTH - 1).trimEnd()}…`;
}

function isAuthorizedDomestic(input: EligibilityGateInput): boolean {
  if (input.candidateNeedsSponsorship) return false;
  if (!input.jobCountryCode) return true;
  if (!input.authorizedCountries || input.authorizedCountries.length === 0) return false;
  const target = input.jobCountryCode.trim().toLowerCase();
  return input.authorizedCountries.some((code) => code.trim().toLowerCase() === target);
}

function findHardFailMatch(sentences: readonly string[]): { category: string; clause: string } | null {
  for (const sentence of sentences) {
    for (const rule of HARD_FAIL_RULES) {
      if (rule.pattern.test(sentence)) {
        return { category: rule.category, clause: clampQuote(sentence) };
      }
    }
  }
  return null;
}

function findVerifiedPassClause(sentences: readonly string[]): string | null {
  for (const sentence of sentences) {
    if (VERIFIED_PASS_PATTERN.test(sentence)) {
      return clampQuote(sentence);
    }
  }
  return null;
}

const ISO2_RE = /^[A-Z]{2}$/;
const NON_COUNTRY_ISO2 = new Set(['WW']);

function normalizeIso2(raw: string | undefined): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!ISO2_RE.test(upper) || NON_COUNTRY_ISO2.has(upper)) return null;
  return upper;
}

function resolveSingleCountryCode(input: EligibilityGateInput): string | null {
  if (input.evidencedCountryCodes !== undefined && input.evidencedCountryCodes.length > 0) {
    const valid = [...new Set(input.evidencedCountryCodes.map(normalizeIso2).filter((c): c is string => c !== null))];
    return valid.length === 1 ? valid[0]! : null;
  }
  return normalizeIso2(input.jobCountryCode);
}

function isValidIsoTimestamp(value: string | undefined): boolean {
  return Boolean(value && value.trim().length > 0 && !Number.isNaN(Date.parse(value)));
}

function parseValidAttestation(
  entry: NonNullable<AnswerVault['workAuthByCountry']>[string] | undefined,
): { authorizedNow: boolean; needsSponsorship: boolean } | null {
  if (!entry || !isValidIsoTimestamp(entry.attestedAt)) return null;
  if (entry.authorizedNow === null || entry.needsSponsorship === null) return null;
  return { authorizedNow: entry.authorizedNow, needsSponsorship: entry.needsSponsorship };
}

function buildUnverifiedResult(highRiskSector: boolean, reasonPrefix = ''): EligibilityGateResult {
  const label = highRiskSector ? 'Unverified · High-Risk Sector' : 'Sponsorship Unverified';
  const base = highRiskSector
    ? 'Silence is not permission. This high-risk sector often requires citizenship, clearance, or local work rights — verify on the employer career site before applying.'
    : 'Silence is not permission. No explicit sponsorship policy found — confirm work-authorization eligibility before applying.';
  return { status: 'unverified', label, quotedClause: null, highRiskSector, reason: reasonPrefix ? `${reasonPrefix} ${base}` : base };
}

function buildFailResult(reason: string, quotedClause: string | null, highRiskSector: boolean): EligibilityGateResult {
  return { status: 'fail', label: 'Eligibility Hard Stop', quotedClause, highRiskSector, reason };
}

function buildUnconfirmedResult(reason: string, highRiskSector: boolean): EligibilityGateResult {
  return { status: 'unverified', label: 'Work-Auth Unconfirmed', quotedClause: null, highRiskSector, reason };
}

function evaluatePostingSponsorship(
  input: EligibilityGateInput,
  highRiskSector: boolean,
  reasonPrefix = '',
): EligibilityGateResult {
  const sentences = splitSentences(input.jobText);
  const hardFail = findHardFailMatch(sentences);
  if (hardFail) {
    const detail = `${hardFail.category} detected verbatim in posting.`;
    return buildFailResult(reasonPrefix ? `${reasonPrefix} ${detail}` : detail, hardFail.clause, highRiskSector);
  }
  if (input.sponsorshipEvidence === 'not_offered') {
    const detail = 'Posting explicitly states sponsorship is not offered.';
    return buildFailResult(reasonPrefix ? `${reasonPrefix} ${detail}` : detail, null, highRiskSector);
  }
  const passClause = findVerifiedPassClause(sentences);
  if (passClause || input.sponsorshipEvidence === 'offered' || input.visaFriendlyFlag === true) {
    const detail = passClause
      ? 'Explicit visa sponsorship language detected in posting.'
      : 'Role is marked as visa-friendly.';
    return {
      status: 'pass',
      label: 'Visa Sponsorship Verified',
      quotedClause: passClause,
      highRiskSector,
      reason: reasonPrefix ? `${reasonPrefix} ${detail}` : detail,
    };
  }
  return buildUnverifiedResult(highRiskSector, reasonPrefix);
}

function evaluateWithVault(input: EligibilityGateInput, highRiskSector: boolean): EligibilityGateResult {
  const country = input.jobWorkMode === 'remote' ? null : resolveSingleCountryCode(input);
  const att = country ? parseValidAttestation(input.workAuthByCountry?.[country]) : null;
  if (country && att) {
    if (att.authorizedNow && !att.needsSponsorship) {
      return {
        status: 'not_applicable',
        label: 'Work-Auth Clear',
        quotedClause: null,
        highRiskSector,
        reason: `Your ${country} Answer Vault attestation confirms you are authorized to work in ${country} without sponsorship.`,
      };
    }
    const prefix = `Your ${country} attestation indicates sponsorship or work authorization is required.`;
    return evaluatePostingSponsorship(input, highRiskSector, prefix);
  }
  const hardFail = findHardFailMatch(splitSentences(input.jobText));
  if (hardFail) return buildFailResult(`${hardFail.category} detected verbatim in posting.`, hardFail.clause, highRiskSector);
  if (input.sponsorshipEvidence === 'not_offered') {
    return buildFailResult('Posting explicitly states sponsorship is not offered.', null, highRiskSector);
  }
  const reason = country
    ? `Add your work-authorization attestation for ${country} in Answer Vault before relying on eligibility.`
    : 'Confirm the work country and your work-authorization attestation in Answer Vault before applying.';
  return buildUnconfirmedResult(reason, highRiskSector);
}

export function evaluateEligibilityGate(input: EligibilityGateInput): EligibilityGateResult {
  const highRiskSector = HIGH_RISK_SECTOR_PATTERN.test(input.jobText);
  if (input.workAuthByCountry !== undefined) return evaluateWithVault(input, highRiskSector);
  if (isAuthorizedDomestic(input)) {
    return {
      status: 'not_applicable',
      label: 'Work-Auth Clear',
      quotedClause: null,
      highRiskSector,
      reason: 'Candidate does not require sponsorship for this role location.',
    };
  }
  return evaluatePostingSponsorship(input, highRiskSector);
}
