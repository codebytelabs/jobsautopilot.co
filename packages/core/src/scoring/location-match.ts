import { GLOBAL_MACRO_REGIONS } from '../country/global-atlas';
import type { PortalJob, PostingEvidence, ProfileLoop } from '../types/autopilot';

export type MatchTriState = 'match' | 'mismatch' | 'unknown';

export interface PostingGeographyEvaluation {
  workMode: PostingEvidence['workMode'];
  countryCodes: string[];
  remoteEligibility: PostingEvidence['remoteEligibility'];
  geoStatus: MatchTriState;
  modeStatus: MatchTriState;
  countryAligned: boolean;
  modeAligned: boolean;
  locationLabel: string;
}

const WORLDWIDE_TOKENS = new Set([
  'WORLDWIDE_REMOTE',
  'WORLDWIDE REMOTE',
  'WORLDWIDE',
  'GLOBAL',
  'GLOBAL REMOTE',
  'REMOTE',
  'ANYWHERE',
]);

const COUNTRY_ALIASES: Record<string, string> = {
  UK: 'GB',
  USA: 'US',
  UAE: 'AE',
};

const MACRO_EXPANSION: Record<string, readonly string[]> = {
  NORTH_AMERICA: ['US', 'CA', 'MX'],
  LATAM: ['BR', 'AR', 'CO', 'CL', 'PE', 'UY', 'EC', 'CR', 'PA', 'MX'],
  UK_IRELAND: ['GB', 'IE'],
  EUROPE_EEA: [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE',
    'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH',
  ],
  EU: [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
    'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  ],
  EMEA: [
    'GB', 'IE', 'DE', 'FR', 'NL', 'ES', 'IT', 'PT', 'BE', 'AT', 'CH', 'SE', 'NO', 'DK', 'FI', 'PL',
    'AE', 'SA', 'QA', 'EG', 'ZA', 'NG', 'KE', 'IL',
  ],
  APAC: ['SG', 'JP', 'KR', 'TW', 'HK', 'AU', 'NZ', 'IN', 'ID', 'MY', 'VN', 'PH', 'TH'],
  MENA_GCC: ['AE', 'SA', 'QA', 'EG', 'BH', 'KW', 'OM', 'JO', 'IL', 'LB'],
  AFRICA: ['ZA', 'NG', 'KE', 'GH', 'EG', 'MA', 'TN', 'RW', 'ET', 'TZ', 'UG'],
  SOUTH_SE_ASIA: ['IN', 'SG', 'ID', 'MY', 'VN', 'PH', 'TH', 'LK', 'BD', 'PK'],
  EAST_ASIA: ['JP', 'KR', 'TW', 'HK', 'CN', 'MN'],
  OCEANIA: ['AU', 'NZ'],
};

const NON_COUNTRY_MARKERS = new Set(['OTHER', 'WW', 'UNKNOWN', 'REMOTE', 'WORLDWIDE', 'GLOBAL', 'ANYWHERE']);

export function normalizeCountryCode(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!upper) return '';
  return COUNTRY_ALIASES[upper] ?? upper;
}

export function expandTargetRegions(targets: readonly string[]): {
  wantsWorldwideRemote: boolean;
  countryCodes: Set<string>;
} {
  let wantsWorldwideRemote = false;
  const countryCodes = new Set<string>();
  const macroIds = new Set(GLOBAL_MACRO_REGIONS.map((r) => r.code));
  for (const raw of targets) {
    const upper = raw.trim().toUpperCase();
    if (!upper) continue;
    if (WORLDWIDE_TOKENS.has(upper)) {
      wantsWorldwideRemote = true;
      continue;
    }
    const expanded = MACRO_EXPANSION[upper];
    if (expanded) {
      for (const code of expanded) countryCodes.add(code);
      continue;
    }
    if (macroIds.has(upper)) {
      const region = GLOBAL_MACRO_REGIONS.find((r) => r.code === upper);
      for (const c of region?.sampleCountries ?? []) {
        const norm = normalizeCountryCode(c);
        if (norm.length === 2) countryCodes.add(norm);
      }
      continue;
    }
    const normalized = normalizeCountryCode(upper);
    if (normalized.length === 2 && !NON_COUNTRY_MARKERS.has(normalized)) {
      countryCodes.add(normalized);
    }
  }
  return { wantsWorldwideRemote, countryCodes };
}

function expandPostingCodes(codes: readonly string[]): string[] {
  const out = new Set<string>();
  for (const raw of codes) {
    const norm = normalizeCountryCode(raw);
    if (!norm || NON_COUNTRY_MARKERS.has(norm)) continue;
    const macro = MACRO_EXPANSION[norm];
    if (macro) {
      for (const c of macro) out.add(c);
    } else if (norm.length === 2) {
      out.add(norm);
    }
  }
  return [...out];
}

function resolveEffectivePostingGeo(job: PortalJob): {
  workMode: PostingEvidence['workMode'];
  countryCodes: string[];
  remoteEligibility: PostingEvidence['remoteEligibility'];
} {
  if (job.posting) {
    return {
      workMode: job.posting.workMode,
      countryCodes: expandPostingCodes(job.posting.countryCodes),
      remoteEligibility: {
        kind: job.posting.remoteEligibility.kind,
        countryCodes: expandPostingCodes(job.posting.remoteEligibility.countryCodes),
      },
    };
  }
  const codes = expandPostingCodes([job.countryCode]);
  const locLower = job.location.toLowerCase();
  const saysWorldwide = /\b(worldwide|anywhere|global remote|remote\s*[-–(]\s*global)\b/i.test(locLower);
  const remoteEligibility: PostingEvidence['remoteEligibility'] =
    job.workMode !== 'remote'
      ? { kind: 'unknown', countryCodes: [] }
      : saysWorldwide && codes.length === 0
        ? { kind: 'worldwide', countryCodes: [] }
        : codes.length > 0
          ? { kind: 'restricted', countryCodes: codes }
          : job.countryCode.trim().toUpperCase() === 'REMOTE'
            ? { kind: 'worldwide', countryCodes: [] }
            : { kind: 'unknown', countryCodes: [] };
  return { workMode: job.workMode, countryCodes: codes, remoteEligibility };
}

function hasIntersection(a: readonly string[], b: ReadonlySet<string>): boolean {
  return a.some((code) => b.has(code));
}

function computeGeoStatus(
  workMode: PostingEvidence['workMode'],
  countryCodes: readonly string[],
  remoteEligibility: PostingEvidence['remoteEligibility'],
  targets: { wantsWorldwideRemote: boolean; countryCodes: Set<string> },
): MatchTriState {
  if (workMode === 'remote') {
    if (remoteEligibility.kind === 'worldwide') {
      return targets.wantsWorldwideRemote || targets.countryCodes.size > 0 ? 'match' : 'mismatch';
    }
    if (remoteEligibility.kind === 'restricted') {
      if (remoteEligibility.countryCodes.length === 0) return 'unknown';
      return hasIntersection(remoteEligibility.countryCodes, targets.countryCodes) ? 'match' : 'mismatch';
    }
    return 'unknown';
  }
  if (workMode === 'unknown') {
    if (countryCodes.length > 0 && targets.countryCodes.size > 0 && !hasIntersection(countryCodes, targets.countryCodes)) {
      return 'mismatch';
    }
    return 'unknown';
  }
  if (countryCodes.length === 0) return 'unknown';
  return hasIntersection(countryCodes, targets.countryCodes) ? 'match' : 'mismatch';
}

function buildLocationLabel(
  geoStatus: MatchTriState,
  modeStatus: MatchTriState,
  workMode: PostingEvidence['workMode'],
  countryCodes: readonly string[],
  remoteEligibility: PostingEvidence['remoteEligibility'],
  fallbackCountry: string,
): string {
  const normFallback = normalizeCountryCode(fallbackCountry);
  const safeFallback = normFallback && !NON_COUNTRY_MARKERS.has(normFallback) ? normFallback : 'location unknown';
  const place =
    workMode === 'remote' && remoteEligibility.kind === 'worldwide'
      ? 'worldwide'
      : workMode === 'remote' && remoteEligibility.kind === 'restricted' && remoteEligibility.countryCodes.length > 0
        ? `restricted to ${remoteEligibility.countryCodes.join('/')}`
        : countryCodes.length > 0
          ? countryCodes.join('/')
          : safeFallback;
  if (geoStatus === 'mismatch') return `Outside target region · ${workMode} (${place})`;
  if (modeStatus === 'mismatch') return `Work mode outside target · ${workMode} (${place})`;
  if (geoStatus === 'unknown' || modeStatus === 'unknown') {
    return `Location review · ${workMode} (${place})`;
  }
  return `Target region · ${workMode} (${place})`;
}

export function evaluatePostingGeography(loop: ProfileLoop, job: PortalJob): PostingGeographyEvaluation {
  const effective = resolveEffectivePostingGeo(job);
  const targets = expandTargetRegions(loop.targetCountries);
  const modeStatus: MatchTriState =
    effective.workMode === 'unknown'
      ? 'unknown'
      : loop.workModes.includes(effective.workMode)
        ? 'match'
        : 'mismatch';
  const geoStatus = computeGeoStatus(effective.workMode, effective.countryCodes, effective.remoteEligibility, targets);
  return {
    workMode: effective.workMode,
    countryCodes: effective.countryCodes,
    remoteEligibility: effective.remoteEligibility,
    geoStatus,
    modeStatus,
    countryAligned: geoStatus === 'match',
    modeAligned: modeStatus === 'match',
    locationLabel: buildLocationLabel(
      geoStatus,
      modeStatus,
      effective.workMode,
      effective.countryCodes,
      effective.remoteEligibility,
      job.countryCode,
    ),
  };
}
