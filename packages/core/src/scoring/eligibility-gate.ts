export type EligibilityStatus = 'pass' | 'fail' | 'unverified' | 'not_applicable';

export interface EligibilityGateInput {
  jobText: string;
  jobCountryCode?: string;
  visaFriendlyFlag?: boolean;
  sponsorshipEvidence?: 'offered' | 'not_offered' | 'unknown';
  candidateNeedsSponsorship: boolean;
  authorizedCountries?: readonly string[];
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
      /\b(must\s+be\s+(?:a|an)\s+(?:u\.?s\.?|united\s+states|uk|british|eu|european|australian|canadian|singaporean?)\s+citizen|citizenship\s+(?:is\s+)?required|citizens\s+only|(?:u\.?s\.?|uk|eu|australian|canadian)\s+citizens?\s+only)\b/i,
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

function buildUnverifiedResult(highRiskSector: boolean): EligibilityGateResult {
  const label = highRiskSector ? 'Unverified · High-Risk Sector' : 'Sponsorship Unverified';
  const reason = highRiskSector
    ? 'Silence is not permission. This high-risk sector often requires citizenship, clearance, or local work rights — verify on the employer career site before applying.'
    : 'Silence is not permission. No explicit sponsorship policy found — confirm work-authorization eligibility before applying.';
  return { status: 'unverified', label, quotedClause: null, highRiskSector, reason };
}

function buildFailResult(reason: string, quotedClause: string | null, highRiskSector: boolean): EligibilityGateResult {
  return { status: 'fail', label: 'Eligibility Hard Stop', quotedClause, highRiskSector, reason };
}

export function evaluateEligibilityGate(input: EligibilityGateInput): EligibilityGateResult {
  const highRiskSector = HIGH_RISK_SECTOR_PATTERN.test(input.jobText);
  if (isAuthorizedDomestic(input)) {
    return {
      status: 'not_applicable',
      label: 'Work-Auth Clear',
      quotedClause: null,
      highRiskSector,
      reason: 'Candidate does not require sponsorship for this role location.',
    };
  }
  const sentences = splitSentences(input.jobText);
  const hardFail = findHardFailMatch(sentences);
  if (hardFail) return buildFailResult(`${hardFail.category} detected verbatim in posting.`, hardFail.clause, highRiskSector);
  if (input.sponsorshipEvidence === 'not_offered') {
    return buildFailResult('Posting explicitly states sponsorship is not offered.', null, highRiskSector);
  }
  const passClause = findVerifiedPassClause(sentences);
  if (passClause || input.sponsorshipEvidence === 'offered' || input.visaFriendlyFlag === true) {
    return {
      status: 'pass',
      label: 'Visa Sponsorship Verified',
      quotedClause: passClause,
      highRiskSector,
      reason: passClause
        ? 'Explicit visa sponsorship language detected in posting.'
        : 'Role is marked as visa-friendly.',
    };
  }
  return buildUnverifiedResult(highRiskSector);
}
