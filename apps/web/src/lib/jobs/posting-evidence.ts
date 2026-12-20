import type { PortalJob, PostingEvidence } from '@ja/core/types';

export const LIVE_FEED_FRESHNESS_WINDOW_MS = 15 * 60 * 1000;

const TRACKING_PARAMS = new Set([
  'ref', 'referer', 'referrer', 'source', 'src', 'gh_src', 'fbclid', 'gclid',
  'mc_cid', 'mc_eid', 'igshid', 'tracking', 'trk', 'lever-source', 'lever-origin',
  'ashby_source', 's', 'share', 'campaign', 'medium',
]);

const SOURCE_TRUST_RANK: Record<PostingEvidence['sourceKind'], number> = {
  official_ats: 4,
  aggregator: 3,
  sample: 2,
  unknown: 1,
  pasted: 0,
};

const COUNTRY_TOKEN_RULES: ReadonlyArray<readonly [string, RegExp]> = [
  ['CA', /\b(canada|toronto|vancouver|montreal|calgary|ottawa|winnipeg)\b/i],
  ['US', /\b(united states|usa|new york|san francisco|seattle|austin|boston|chicago|los angeles|denver|nyc|sf)\b/i],
  ['BR', /\b(brazil|são paulo|sao paulo|rio de janeiro|belo horizonte)\b/i],
  ['MX', /\b(mexico|mexico city|guadalajara|monterrey)\b/i],
  ['GB', /\b(united kingdom|uk|london|england|scotland|manchester|edinburgh|cambridge)\b/i],
  ['IE', /\b(ireland|dublin|cork|galway)\b/i],
  ['DE', /\b(germany|deutschland|berlin|munich|hamburg|frankfurt)\b/i],
  ['AT', /\b(austria|vienna|wien|graz|linz|salzburg)\b/i],
  ['FR', /\b(france|paris|lyon|marseille)\b/i],
  ['ES', /\b(spain|madrid|barcelona|valencia)\b/i],
  ['IT', /\b(italy|milan|rome|turin)\b/i],
  ['PT', /\b(portugal|lisbon|porto)\b/i],
  ['NL', /\b(netherlands|amsterdam|rotterdam|the hague)\b/i],
  ['BE', /\b(belgium|brussels|antwerp)\b/i],
  ['PL', /\b(poland|warsaw|krakow|wrocław|wroclaw)\b/i],
  ['SE', /\b(sweden|stockholm|gothenburg|malmö|malmo)\b/i],
  ['NO', /\b(norway|oslo)\b/i],
  ['DK', /\b(denmark|copenhagen)\b/i],
  ['FI', /\b(finland|helsinki)\b/i],
  ['CH', /\b(switzerland|zurich|geneva|bern|basel)\b/i],
  ['SA', /\b(saudi|riyadh|jeddah|ksa)\b/i],
  ['AE', /\b(uae|dubai|abu dhabi|emirates)\b/i],
  ['NG', /\b(nigeria|lagos|abuja)\b/i],
  ['ZA', /\b(south africa|johannesburg|cape town|durban)\b/i],
  ['IN', /\b(india|bengaluru|bangalore|mumbai|hyderabad|delhi|pune|chennai)\b/i],
  ['SG', /\b(singapore)\b/i],
  ['HK', /\b(hong kong)\b/i],
  ['JP', /\b(japan|tokyo|osaka|yokohama)\b/i],
  ['KR', /\b(south korea|korea|seoul|busan)\b/i],
  ['TW', /\b(taiwan|taipei|taichung)\b/i],
  ['ID', /\b(indonesia|jakarta|surabaya)\b/i],
  ['VN', /\b(vietnam|ho chi minh|hanoi)\b/i],
  ['PH', /\b(philippines|manila)\b/i],
  ['MY', /\b(malaysia|kuala lumpur)\b/i],
  ['AU', /\b(australia|sydney|melbourne|brisbane|perth)\b/i],
  ['NZ', /\b(new zealand|auckland|wellington|christchurch)\b/i],
];

const SHORT_ISO_CODE_RE = /\b(US|CA|MX|BR|GB|UK|IE|DE|AT|FR|ES|IT|PT|NL|BE|PL|SE|NO|DK|FI|CH|SA|AE|SG|HK|JP|KR|TW|IN|ID|VN|PH|MY|AU|NZ|ZA|NG)\b/g;
const ISO_ALIAS: Record<string, string> = { UK: 'GB', UAE: 'AE', USA: 'US' };

export function isWithinFreshnessWindow(
  checkedAt: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!checkedAt) return false;
  const parsed = Date.parse(checkedAt);
  if (!Number.isFinite(parsed)) return false;
  const age = now - parsed;
  return age >= -60_000 && age <= LIVE_FEED_FRESHNESS_WINDOW_MS;
}

export function formatCheckedAtTime(checkedAt: string | null | undefined): string {
  if (!checkedAt) return 'unknown';
  const parsed = Date.parse(checkedAt);
  if (!Number.isFinite(parsed)) return 'unknown';
  return new Date(parsed).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function parseAshbyWorkMode(workplaceType: unknown): PostingEvidence['workMode'] {
  if (typeof workplaceType !== 'string') return 'unknown';
  const norm = workplaceType.trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (norm === 'remote') return 'remote';
  if (norm === 'hybrid') return 'hybrid';
  if (norm === 'onsite') return 'onsite';
  return 'unknown';
}

export function extractCountryCodes(location: string): string[] {
  const out = new Set<string>();
  for (const [code, re] of COUNTRY_TOKEN_RULES) {
    if (re.test(location)) out.add(code);
  }
  const matches = location.match(SHORT_ISO_CODE_RE) ?? [];
  for (const m of matches) {
    out.add(ISO_ALIAS[m] ?? m);
  }
  return [...out];
}

const JD_LOCATION_CLAUSE_RE = /\b(?:location|based\s+in|located\s+in|offices?\s+in|(?:work|based)\s+(?:in|from|out\s+of)\s+(?:our|the))\s*[:-]?\s*([^\n.;]{2,80})/gi;
const BOUNDED_ISO_RE = /(?:,\s*|\()(US|CA|MX|BR|GB|UK|IE|DE|AT|FR|ES|IT|PT|NL|BE|PL|SE|NO|DK|FI|CH|SA|AE|SG|HK|JP|KR|TW|IN|ID|VN|PH|MY|AU|NZ|ZA|NG)\b/g;

/** Extracts explicit country codes from JD header/location clauses without matching bare prose acronyms like IT/IN/NO. */
export function extractCountryCodesFromJdText(text: string): string[] {
  const out = new Set<string>();
  const addFullNames = (chunk: string): void => {
    for (const [code, re] of COUNTRY_TOKEN_RULES) if (re.test(chunk)) out.add(code);
  };
  for (const match of text.matchAll(JD_LOCATION_CLAUSE_RE)) {
    const clause = match[1] ?? '';
    addFullNames(clause);
    for (const iso of clause.matchAll(BOUNDED_ISO_RE)) if (iso[1]) out.add(ISO_ALIAS[iso[1]] ?? iso[1]);
  }
  const header = text.slice(0, 400);
  addFullNames(header);
  for (const iso of header.matchAll(BOUNDED_ISO_RE)) if (iso[1]) out.add(ISO_ALIAS[iso[1]] ?? iso[1]);
  return [...out];
}

export function inferRemoteEligibility(
  location: string,
  workMode: PostingEvidence['workMode'],
  text = '',
): PostingEvidence['remoteEligibility'] {
  if (workMode !== 'remote') return { kind: 'unknown', countryCodes: [] };
  const locCodes = extractCountryCodes(location);
  const restrictedMatch = /\b(?:remote\s*(?:[-–(,:]|in)\s*|only\s+in\s+|must\s+reside\s+in\s+)([a-z\s,]+?)(?:\)|\.|;|\n|$)/i.exec(`${location}\n${text}`);
  const textRestrictionCodes = restrictedMatch ? extractCountryCodes(restrictedMatch[1] ?? '') : [];
  const restrictedCodes = [...new Set([...locCodes, ...textRestrictionCodes])];
  const saysWorldwide = /\b(worldwide|anywhere\s+in\s+the\s+world|work\s+from\s+anywhere|global\s+remote|remote\s*[-–(]\s*(?:global|worldwide|anywhere))\b/i.test(
    `${location} ${text}`,
  );
  const explicitOnly = /\b(?:us|u\.s\.|united states|uk|canada|eu|europe|singapore|germany|australia)\s+only\b/i.test(`${location} ${text}`);
  if (saysWorldwide && !explicitOnly && restrictedCodes.length === 0) {
    return { kind: 'worldwide', countryCodes: [] };
  }
  if (restrictedCodes.length > 0) {
    return { kind: 'restricted', countryCodes: restrictedCodes };
  }
  return { kind: 'unknown', countryCodes: [] };
}

export function inferSponsorshipEvidence(text: string): PostingEvidence['sponsorship'] {
  const lower = text.toLowerCase();
  if (
    /\b(no\s+(?:visa\s+)?sponsorship|unable\s+to\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|cannot\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|will\s+not\s+(?:provide\s+)?(?:visa\s+)?sponsor(?:ship)?|won't\s+sponsor|not\s+(?:able\s+to\s+|eligible\s+for\s+)(?:visa\s+)?sponsor(?:ship)?|do(?:es)?\s+not\s+(?:offer|provide)\s+(?:visa\s+)?sponsorship|without\s+(?:visa\s+)?sponsorship)\b/.test(
      lower,
    )
  ) {
    return 'not_offered';
  }
  if (
    /\b(visa\s+sponsorship(?:\s+(?:is\s+)?(?:available|provided|offered|supported))?|we\s+(?:do\s+)?sponsor|sponsor(?:s|ship)?\s+(?:work\s+)?visas?|h-?1b\s+transfer|skilled\s+worker\s+visa)\b/.test(
      lower,
    )
  ) {
    return 'offered';
  }
  return 'unknown';
}

function normalizeProviderHost(hostname: string): string {
  const lower = hostname.toLowerCase().replace(/^www\./, '');
  if (lower === 'job-boards.greenhouse.io' || lower === 'job-boards.eu.greenhouse.io' || lower === 'boards.eu.greenhouse.io') {
    return 'boards.greenhouse.io';
  }
  if (lower === 'jobs.eu.lever.co') return 'jobs.lever.co';
  return lower;
}

export interface ProviderPostingIdentity {
  provider: string;
  board: string;
  postingId: string;
}

export function extractProviderPostingIdentity(rawUrl: string): ProviderPostingIdentity | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = normalizeProviderHost(url.hostname);
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'boards.greenhouse.io') {
    const ghJid = url.searchParams.get('gh_jid');
    const board = parts[0] ?? url.searchParams.get('for');
    if (parts.length >= 3 && parts[1] === 'jobs' && parts[0] && parts[2]) {
      return { provider: 'greenhouse', board: parts[0].toLowerCase(), postingId: parts[2].toLowerCase() };
    }
    if (board && ghJid) return { provider: 'greenhouse', board: board.toLowerCase(), postingId: ghJid.toLowerCase() };
  }
  if (host === 'jobs.lever.co' && parts.length >= 2 && parts[0] && parts[1]) {
    return { provider: 'lever', board: parts[0].toLowerCase(), postingId: parts[1].toLowerCase() };
  }
  if (host === 'jobs.ashbyhq.com' && parts.length >= 2 && parts[0] && parts[1]) {
    return { provider: 'ashby', board: parts[0].toLowerCase(), postingId: parts[1].toLowerCase() };
  }
  if (host === 'jobs.smartrecruiters.com' && parts.length >= 2 && parts[0] && parts[1]) {
    return { provider: 'smartrecruiters', board: parts[0].toLowerCase(), postingId: parts[1].toLowerCase() };
  }
  if (host.endsWith('.recruitee.com') && parts[0] === 'o' && parts[1]) {
    const board = host.slice(0, -'.recruitee.com'.length);
    return { provider: 'recruitee', board: board.toLowerCase(), postingId: parts[1].toLowerCase() };
  }
  return null;
}

export function canonicalizePostingUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = normalizeProviderHost(url.hostname);
  const path = url.pathname.replace(/\/+$/, '').replace(/\/(apply|application)$/i, '').toLowerCase();
  const keptParams: Array<[string, string]> = [];
  for (const [key, value] of url.searchParams.entries()) {
    const lowerKey = key.toLowerCase();
    if (lowerKey.startsWith('utm_') || TRACKING_PARAMS.has(lowerKey)) continue;
    keptParams.push([lowerKey, value]);
  }
  keptParams.sort(([a], [b]) => a.localeCompare(b));
  const query = keptParams.length > 0 ? `?${new URLSearchParams(keptParams).toString()}` : '';
  return `https://${host}${path}${query}`;
}

function stableTextHash(text: string): string {
  const norm = text.trim().toLowerCase().replace(/\s+/g, ' ');
  let hash = 2166136261;
  for (let i = 0; i < norm.length; i += 1) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function computePostingKey(input: {
  provider?: string;
  board?: string;
  postingId?: string;
  url?: string;
  company?: string;
  title?: string;
  location?: string;
  text?: string;
}): string {
  if (input.provider && input.board && input.postingId) {
    return `${input.provider.trim().toLowerCase()}:${input.board.trim().toLowerCase()}:${input.postingId.trim().toLowerCase()}`;
  }
  if (input.url) {
    const identity = extractProviderPostingIdentity(input.url);
    if (identity) return `${identity.provider}:${identity.board}:${identity.postingId}`;
    const canonical = canonicalizePostingUrl(input.url);
    if (canonical) return `url:${canonical}`;
  }
  const c = (input.company ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const t = (input.title ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const l = (input.location ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  return `pasted:${c}|${t}|${l}|${stableTextHash(input.text ?? '')}`;
}

export function getSourceTrustRank(sourceKind: PostingEvidence['sourceKind'] | undefined): number {
  return SOURCE_TRUST_RANK[sourceKind ?? 'unknown'];
}

export function preferTrustedJobRecord<T extends { posting?: PostingEvidence | undefined }>(existing: T, incoming: T): T {
  const existingRank = getSourceTrustRank(existing.posting?.sourceKind);
  const incomingRank = getSourceTrustRank(incoming.posting?.sourceKind);
  return incomingRank > existingRank ? incoming : existing;
}

export function resolveJobPostingKey(job: PortalJob): string {
  if (job.posting?.postingKey) return job.posting.postingKey;
  return computePostingKey({
    url: job.sourceUrl,
    company: job.company,
    title: job.title,
    location: job.location,
    text: job.descriptionSummary,
  });
}
