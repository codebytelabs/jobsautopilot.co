import type { CvArchetypeId } from '../types/studio-v3';
import { searchGlobalLocations } from './global-atlas';

export type CanonicalArchetypeId = Exclude<CvArchetypeId, 'auto'>;

export interface CvArchetypePolicy {
  readonly id: CanonicalArchetypeId;
  readonly label: string;
  readonly paperSize: 'letter' | 'A4';
  readonly maxPages: number;
  readonly seniorMaxPages: number;
  readonly allowPhoto: boolean;
  readonly defaultShowPhoto: boolean;
  readonly showSummary: boolean;
  readonly summaryHeading: string;
  readonly skillsPosition: 'top' | 'bottom';
  readonly complianceStripFields: readonly string[];
  readonly showReferees: boolean;
  readonly dateFormat: 'MMM YYYY' | 'MM/YYYY';
  readonly spellingLocale: 'en-US' | 'en-GB';
}

export const CV_ARCHETYPES: Record<CanonicalArchetypeId, CvArchetypePolicy> = {
  americas_letter: {
    id: 'americas_letter',
    label: 'Americas Compact ATS (US / Canada / LATAM)',
    paperSize: 'letter',
    maxPages: 1,
    seniorMaxPages: 2,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Summary',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-US',
  },
  uk_commonwealth_a4: {
    id: 'uk_commonwealth_a4',
    label: 'UK, Ireland & Commonwealth 2-Page A4',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 2,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Personal Profile',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-GB',
  },
  eu_dach_a4: {
    id: 'eu_dach_a4',
    label: 'Continental Europe & DACH Modern A4 (Non-Europass)',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 2,
    allowPhoto: true,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Profile',
    skillsPosition: 'bottom',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MM/YYYY',
    spellingLocale: 'en-GB',
  },
  eu_nordic_benelux_a4: {
    id: 'eu_nordic_benelux_a4',
    label: 'Nordics, Benelux & Western EU Impact A4',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 2,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Summary',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-GB',
  },
  mena_gcc_a4: {
    id: 'mena_gcc_a4',
    label: 'Middle East & GCC Executive A4',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 3,
    allowPhoto: true,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Executive Summary',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-GB',
  },
  apac_metrics_a4: {
    id: 'apac_metrics_a4',
    label: 'India, Singapore & APAC Technical Metrics A4',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 2,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Engineering Summary',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-GB',
  },
  oceania_a4: {
    id: 'oceania_a4',
    label: 'Australia & New Zealand Comprehensive A4',
    paperSize: 'A4',
    maxPages: 3,
    seniorMaxPages: 3,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Career Summary & Key Achievements',
    skillsPosition: 'bottom',
    complianceStripFields: [],
    showReferees: true,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-GB',
  },
  global_universal_a4: {
    id: 'global_universal_a4',
    label: 'Global Borderless ATS Standard (Works Worldwide)',
    paperSize: 'A4',
    maxPages: 2,
    seniorMaxPages: 2,
    allowPhoto: false,
    defaultShowPhoto: false,
    showSummary: true,
    summaryHeading: 'Professional Summary',
    skillsPosition: 'top',
    complianceStripFields: [],
    showReferees: false,
    dateFormat: 'MMM YYYY',
    spellingLocale: 'en-US',
  },
};

const ARCHETYPE_GROUPS: ReadonlyArray<readonly [CanonicalArchetypeId, readonly string[]]> = [
  ['americas_letter', ['US', 'USA', 'CA', 'MX', 'BR', 'AR', 'CO', 'CL', 'PE', 'UY', 'CR', 'NORTH_AMERICA', 'LATAM']],
  ['uk_commonwealth_a4', ['GB', 'UK', 'IE', 'ZA', 'NG', 'KE', 'GH', 'UK_IRELAND', 'AFRICA']],
  ['eu_dach_a4', ['DE', 'AT', 'CH', 'FR', 'ES', 'IT', 'PT', 'PL', 'CZ', 'HU', 'RO', 'GR', 'EUROPE_EEA']],
  ['eu_nordic_benelux_a4', ['NL', 'BE', 'LU', 'SE', 'NO', 'DK', 'FI', 'IS', 'EE', 'LV', 'LT']],
  ['mena_gcc_a4', ['AE', 'UAE', 'SA', 'QA', 'KW', 'BH', 'OM', 'JO', 'EG', 'MA', 'MENA_GCC']],
  ['apac_metrics_a4', ['IN', 'SG', 'MY', 'ID', 'PH', 'VN', 'TH', 'PK', 'BD', 'LK', 'JP', 'KR', 'TW', 'HK', 'SOUTH_SE_ASIA', 'EAST_ASIA']],
  ['oceania_a4', ['AU', 'NZ', 'OCEANIA']],
];

const TOKEN_TO_ARCHETYPE = new Map<string, CanonicalArchetypeId>(
  ARCHETYPE_GROUPS.flatMap(([id, codes]) => codes.map((code) => [code, id] as const)),
);

function lookupDirectToken(raw: string): CanonicalArchetypeId | undefined {
  const upper = raw.trim().toUpperCase();
  if (!upper) return undefined;
  if (
    upper === 'WORLDWIDE' ||
    upper === 'REMOTE' ||
    upper === 'WORLDWIDE REMOTE' ||
    upper === 'WORLDWIDE_REMOTE' ||
    upper === 'ANYWHERE'
  ) {
    return 'global_universal_a4';
  }
  return TOKEN_TO_ARCHETYPE.get(upper);
}

function resolveFromSearch(segment: string): CanonicalArchetypeId | undefined {
  const clean = segment.replace(/\((?:remote|hybrid|onsite)\)/gi, '').trim();
  if (!clean) return undefined;
  const direct = lookupDirectToken(clean);
  if (direct) return direct;
  const matches = searchGlobalLocations(clean);
  const first = matches[0];
  if (!first) return undefined;
  return lookupDirectToken(first.countryCode ?? first.code);
}

export function resolveCvArchetype(locationOrIso: string, preferred?: CvArchetypeId): CvArchetypePolicy {
  if (preferred && preferred !== 'auto') {
    return CV_ARCHETYPES[preferred];
  }
  const direct = lookupDirectToken(locationOrIso);
  if (direct) return CV_ARCHETYPES[direct];

  for (const part of locationOrIso.split(/[,/|]/)) {
    const resolved = resolveFromSearch(part);
    if (resolved) return CV_ARCHETYPES[resolved];
  }
  return CV_ARCHETYPES.global_universal_a4;
}

export type DocumentPresentationSource =
  | 'document_override'
  | 'global_preference'
  | 'job_market'
  | 'profile_target'
  | 'candidate_location'
  | 'global_default';

export interface DocumentPresentationInput {
  readonly isBaseCv?: boolean | undefined;
  readonly documentArchetype?: CvArchetypeId | undefined;
  readonly globalPreference?: CvArchetypeId | undefined;
  readonly jobCountryCode?: string | undefined;
  readonly jobMarketEvidenced?: boolean | undefined;
  readonly profileTargetCountries?: readonly string[] | undefined;
  readonly candidateLocation?: string | undefined;
}

export interface ResolvedDocumentPresentation {
  readonly archetype: CvArchetypePolicy;
  readonly paperSize: 'letter' | 'A4';
  readonly source: DocumentPresentationSource;
}

const NON_SPECIFIC_MARKETS = new Set([
  'WORLDWIDE', 'REMOTE', 'WORLDWIDE REMOTE', 'WORLDWIDE_REMOTE', 'ANYWHERE', 'GLOBAL', 'INTERNATIONAL',
]);

function isNonSpecificMarket(raw: string): boolean {
  const upper = raw.trim().toUpperCase();
  return !upper || NON_SPECIFIC_MARKETS.has(upper);
}

function resolveSingleEvidencedMarket(raw?: string): CanonicalArchetypeId | undefined {
  if (!raw) return undefined;
  const segments = raw.split(/[,/|]/).map((s) => s.trim()).filter((s) => !isNonSpecificMarket(s));
  if (segments.length === 0) return undefined;
  const resolved = new Set<CanonicalArchetypeId>();
  for (const seg of segments) {
    const match = resolveFromSearch(seg);
    if (match && match !== 'global_universal_a4') resolved.add(match);
  }
  return resolved.size === 1 ? [...resolved][0] : undefined;
}

function resolveFirstExplicitIso2(targets?: readonly string[]): CanonicalArchetypeId | undefined {
  if (!targets) return undefined;
  for (const raw of targets) {
    const upper = raw.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(upper)) {
      const match = TOKEN_TO_ARCHETYPE.get(upper);
      if (match) return match;
    }
  }
  return undefined;
}

function makePresentation(id: CanonicalArchetypeId, source: DocumentPresentationSource): ResolvedDocumentPresentation {
  const archetype = CV_ARCHETYPES[id];
  return { archetype, paperSize: archetype.paperSize, source };
}

/** Single authoritative presentation resolver honoring LR-05 precedence rules. */
export function resolveDocumentPresentation(input: DocumentPresentationInput): ResolvedDocumentPresentation {
  if (input.documentArchetype && input.documentArchetype !== 'auto') {
    return makePresentation(input.documentArchetype, 'document_override');
  }
  if (input.globalPreference && input.globalPreference !== 'auto') {
    return makePresentation(input.globalPreference, 'global_preference');
  }
  if (!input.isBaseCv && input.jobMarketEvidenced !== false) {
    const jobMatch = resolveSingleEvidencedMarket(input.jobCountryCode);
    if (jobMatch) return makePresentation(jobMatch, 'job_market');
  }
  const targetMatch = resolveFirstExplicitIso2(input.profileTargetCountries);
  if (targetMatch) return makePresentation(targetMatch, 'profile_target');
  const locMatch = resolveSingleEvidencedMarket(input.candidateLocation);
  if (locMatch) return makePresentation(locMatch, 'candidate_location');
  return makePresentation('global_universal_a4', 'global_default');
}
