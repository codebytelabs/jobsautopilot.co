import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import type { PostingEvidence } from '@ja/core/types';
import type { LiveAtsProvider, LiveJobDto } from './live-types';
import {
  computePostingKey,
  extractCountryCodes,
  inferRemoteEligibility,
  inferSponsorshipEvidence,
} from './posting-evidence';

const SKILL_VOCAB: ReadonlyArray<readonly [string, RegExp]> = [
  ['Go', /\bGo\b|golang/],
  ['TypeScript', /typescript/i],
  ['JavaScript', /javascript/i],
  ['Python', /python/i],
  ['Rust', /\brust\b/i],
  ['Java', /\bjava\b/i],
  ['Kotlin', /kotlin/i],
  ['Swift', /\bswift\b/i],
  ['Ruby', /\bruby\b/i],
  ['C++', /c\+\+/i],
  ['React', /\breact\b/i],
  ['Next.js', /next\.?js/i],
  ['Node.js', /node\.?js/i],
  ['PostgreSQL', /postgres/i],
  ['MySQL', /mysql/i],
  ['Redis', /\bredis\b/i],
  ['Kafka', /kafka/i],
  ['Kubernetes', /kubernetes|\bk8s\b/i],
  ['Docker', /docker/i],
  ['AWS', /\baws\b/i],
  ['GCP', /\bgcp\b|google cloud/i],
  ['Terraform', /terraform/i],
  ['gRPC', /grpc/i],
  ['GraphQL', /graphql/i],
  ['RAG', /\brag\b|retrieval[- ]augmented/i],
  ['LLM Evals', /\bevals?\b|evaluation/i],
  ['LLM', /\bllms?\b|large language model/i],
  ['pgvector', /pgvector|vector (database|search)/i],
  ['Machine Learning', /machine learning|\bml\b/i],
  ['PyTorch', /pytorch/i],
  ['Spark', /\bspark\b/i],
  ['Snowflake', /snowflake/i],
  ['Stripe', /\bstripe\b/i],
  ['SQL', /\bsql\b/i],
  ['Azure', /\bazure\b/i],
  ['Airflow', /\bairflow\b/i],
  ['dbt', /\bdbt\b/i],
  ['ClickHouse', /clickhouse/i],
  ['Distributed Systems', /distributed systems?/i],
];

const ROLE_RE = /engineer|developer|scientist|architect|\bsre\b|devops|machine learning|\bml\b|database|\bdba\b|infrastructure|cloud|platform|analytics/i;
const EXCLUDED_ROLE_RE =
  /sales|account (executive|manager)|recruit|marketing|counsel|legal|finance|customer success|partnership|solutions|sourcer|people partner|support specialist/i;

const COUNTRY_RULES: ReadonlyArray<readonly [string, RegExp]> = [
  ['CA', /canada|toronto|vancouver|montreal|calgary|ottawa|winnipeg/i],
  ['US', /united states|\busa?\b|new york|san francisco|seattle|austin|boston|chicago|los angeles|denver|\bnyc\b|\bsf\b/i],
  ['BR', /brazil|são paulo|sao paulo|rio de janeiro|belo horizonte/i],
  ['MX', /mexico|mexico city|guadalajara|monterrey/i],
  ['UK', /london|united kingdom|\buk\b|england|scotland|manchester/i],
  ['IE', /ireland|dublin|cork|galway/i],
  ['DE', /berlin|munich|germany|hamburg|deutschland|frankfurt/i],
  ['AT', /austria|vienna|wien|graz|linz|salzburg/i],
  ['FR', /france|paris|lyon|marseille/i],
  ['ES', /spain|madrid|barcelona|valencia/i],
  ['IT', /italy|milan|rome|turin/i],
  ['PT', /portugal|lisbon|porto/i],
  ['NL', /amsterdam|netherlands|rotterdam|the hague/i],
  ['BE', /belgium|brussels|antwerp/i],
  ['PL', /poland|warsaw|krakow|wrocław|wroclaw/i],
  ['SE', /sweden|stockholm|gothenburg|malmö|malmo/i],
  ['NO', /norway|oslo/i],
  ['DK', /denmark|copenhagen/i],
  ['FI', /finland|helsinki/i],
  ['CH', /switzerland|zurich|geneva|bern|basel/i],
  ['SA', /saudi|riyadh|jeddah|\bksa\b/i],
  ['UAE', /dubai|abu dhabi|\buae\b|emirates/i],
  ['NG', /nigeria|lagos|abuja/i],
  ['ZA', /south africa|johannesburg|cape town|durban/i],
  ['IN', /india|bengaluru|bangalore|mumbai|hyderabad|delhi|pune|chennai/i],
  ['SG', /singapore/i],
  ['HK', /hong kong/i],
  ['JP', /japan|tokyo|osaka|yokohama/i],
  ['KR', /south korea|korea|seoul|busan/i],
  ['TW', /taiwan|taipei|taichung/i],
  ['ID', /indonesia|jakarta|surabaya/i],
  ['VN', /vietnam|ho chi minh|hanoi/i],
  ['PH', /philippines|manila/i],
  ['MY', /malaysia|kuala lumpur/i],
  ['AU', /sydney|melbourne|australia|brisbane|perth/i],
  ['NZ', /new zealand|auckland|wellington|christchurch/i],
  ['EU', /\beu\b|europe|emea|dach/i],
  ['APAC', /\bapac\b|asia[- ]pacific/i],
  ['Remote', /remote|worldwide|anywhere/i],
];

export function isRelevantRole(title: string): boolean {
  return ROLE_RE.test(title) && !EXCLUDED_ROLE_RE.test(title);
}

export function extractSkills(text: string): string[] {
  return SKILL_VOCAB.filter(([, re]) => re.test(text)).map(([name]) => name);
}

export function inferCountry(location: string): string {
  for (const [code, re] of COUNTRY_RULES) if (re.test(location)) return code;
  return 'Other';
}

export function inferWorkMode(location: string, hint: string): LiveJobDto['workMode'] {
  const joined = `${location} ${hint}`.toLowerCase();
  if (joined.includes('hybrid')) return 'hybrid';
  if (joined.includes('remote')) return 'remote';
  return 'onsite';
}

export function inferVisaFriendly(text: string): boolean {
  const lower = text.toLowerCase();
  if (/no (visa )?sponsorship|unable to sponsor|cannot sponsor|not (able to )?sponsor/.test(lower)) return false;
  return /visa sponsorship|sponsor(s|ship)? (work )?visas?|relocation (support|assistance)/.test(lower);
}

const RELATIVE_AGO_RE =
  /^(\d+)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mon|month|months|y|yr|yrs|year|years)\s*ago$/i;

export function parsePostedDaysAgo(
  iso: string | number | null | undefined,
  now: number,
): number | undefined {
  if (typeof iso === 'number') {
    if (!Number.isFinite(iso) || iso <= 0) return undefined;
    const ms = iso < 1e11 ? iso * 1000 : iso;
    return Math.max(0, Math.floor((now - ms) / 86_400_000));
  }
  if (typeof iso !== 'string') return undefined;
  const trimmed = iso.trim();
  if (!trimmed) return undefined;
  if (/^(today|just now)$/i.test(trimmed)) return 0;
  const rel = RELATIVE_AGO_RE.exec(trimmed);
  if (rel) {
    const val = Number(rel[1]);
    const unit = (rel[2] ?? '').toLowerCase();
    if (unit.startsWith('m') && !unit.startsWith('mo')) return 0;
    if (unit.startsWith('h')) return 0;
    if (unit.startsWith('d')) return val;
    if (unit.startsWith('w')) return val * 7;
    if (unit.startsWith('mo')) return val * 30;
    if (unit.startsWith('y')) return val * 365;
  }
  const ts = Date.parse(trimmed);
  if (!Number.isFinite(ts)) return undefined;
  return Math.max(0, Math.floor((now - ts) / 86_400_000));
}

export function postedAgoLabel(iso: string | number | null | undefined, now: number): string {
  const days = parsePostedDaysAgo(iso, now);
  if (days === undefined) return 'Recently';
  if (days === 0) return 'Today';
  return days < 30 ? `${days}d ago` : `${Math.floor(days / 30)}mo ago`;
}

export function decodeEntities(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function stripHtml(html: string): string {
  const decoded = decodeEntities(html);
  return sanitizeAndGuardPosting(decoded, 'html').cleanedText.replace(/\s+/g, ' ').trim();
}

function resolvePublishedIso(iso: string | number | null | undefined): string | null {
  if (typeof iso === 'number' && Number.isFinite(iso) && iso > 0) {
    const ms = iso < 1e11 ? iso * 1000 : iso;
    return new Date(ms).toISOString();
  }
  if (typeof iso === 'string' && iso.trim()) {
    const ts = Date.parse(iso.trim());
    if (Number.isFinite(ts)) return new Date(ts).toISOString();
  }
  return null;
}

function buildOfficialPostingEvidence(input: {
  provider: LiveAtsProvider;
  boardSlug?: string | undefined;
  externalId: string;
  url: string;
  applyUrl?: string | null | undefined;
  checkedAt?: string | null | undefined;
  workMode: PostingEvidence['workMode'];
  location: string;
  text: string;
  publishedAt: string | null;
}): PostingEvidence {
  const countryCodes = extractCountryCodes(input.location);
  const sponsorship = inferSponsorshipEvidence(input.text);
  return {
    sourceKind: 'official_ats',
    postingKey: computePostingKey({
      provider: input.provider,
      ...(input.boardSlug ? { board: input.boardSlug } : {}),
      postingId: input.externalId,
      url: input.url,
    }),
    applyUrl: input.applyUrl ?? input.url,
    checkedAt: input.checkedAt ?? null,
    publication: 'listed',
    workMode: input.workMode,
    countryCodes,
    remoteEligibility: inferRemoteEligibility(input.location, input.workMode, input.text),
    sponsorship,
    salary: null,
    publishedAt: input.publishedAt,
  };
}

function toLegacyWorkMode(mode: PostingEvidence['workMode']): LiveJobDto['workMode'] {
  return mode === 'unknown' ? 'onsite' : mode;
}

interface BuildDtoInput {
  provider: LiveAtsProvider; company: string; externalId: string; title: string; location: string; url: string;
  text: string; postedAt: string | number | null | undefined; workplaceHint: string; now: number;
  allowAnyRole?: boolean; boardSlug?: string | undefined; applyUrl?: string | null | undefined;
  workModeOverride?: PostingEvidence['workMode'] | undefined; checkedAt?: string | null | undefined;
}

export function buildDto(input: BuildDtoInput): LiveJobDto | null {
  if (!input.url.startsWith('https://') || !input.title.trim()) return null;
  if (!input.allowAnyRole && !isRelevantRole(input.title)) return null;
  const safeTitle = sanitizeAndGuardPosting(input.title, 'text').cleanedText;
  const safeLocation = sanitizeAndGuardPosting(input.location, 'text').cleanedText;
  const safeText = sanitizeAndGuardPosting(input.text).cleanedText.replace(/\s+/g, ' ').trim();
  const postedDaysAgo = parsePostedDaysAgo(input.postedAt, input.now);
  const evidenceMode = input.workModeOverride ?? inferWorkMode(safeLocation, input.workplaceHint);
  const posting = buildOfficialPostingEvidence({ provider: input.provider, boardSlug: input.boardSlug, externalId: input.externalId, url: input.url, applyUrl: input.applyUrl, checkedAt: input.checkedAt ?? new Date(input.now).toISOString(), workMode: evidenceMode, location: safeLocation, text: `${safeTitle} ${safeText}`, publishedAt: resolvePublishedIso(input.postedAt) });
  return {
    id: `live-${input.provider.toLowerCase()}-${input.company.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${input.externalId}`,
    title: safeTitle, company: input.company, location: safeLocation || 'Not specified', countryCode: inferCountry(safeLocation),
    workMode: toLegacyWorkMode(evidenceMode), atsProvider: input.provider, sourceUrl: input.url, summary: safeText.slice(0, 520),
    skills: extractSkills(`${safeTitle} ${safeText}`), visaFriendly: posting.sponsorship === 'offered', postedAgo: postedAgoLabel(input.postedAt, input.now),
    ...(postedDaysAgo !== undefined ? { postedDaysAgo, isFresh: postedDaysAgo <= 7 } : {}), posting,
  };
}
