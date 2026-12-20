import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import type { PostingEvidence } from '@ja/core/types';
import type { LiveAtsProvider, LiveJobDto } from './live-types';
import {
  computePostingKey,
  extractCountryCodes,
  inferRemoteEligibility,
  inferSponsorshipEvidence,
} from './posting-evidence';

export const SKILL_VOCAB: ReadonlyArray<readonly [string, RegExp]> = [
  ['Go', /\bGo\b(?!-to-market|-live)|golang/], ['TypeScript', /typescript/i], ['JavaScript', /javascript/i],
  ['Python', /python/i], ['Rust', /\brust\b/i], ['Java', /\bjava\b/i], ['Kotlin', /kotlin/i],
  ['Swift', /\bswift\b/i], ['Ruby', /\bruby\b/i], ['C++', /c\+\+/i],
  ['C#', /(?<![a-z0-9+#._-])c#(?![a-z0-9+#._-])/i], ['.NET', /(?<![a-z0-9-])\.net\b/i],
  ['PHP', /\bphp\b/i], ['Scala', /\bscala\b/i], ['Elixir', /\belixir\b/i],
  ['React', /\breact\b/i], ['Next.js', /next\.?js/i], ['Node.js', /node\.?js/i],
  ['PostgreSQL', /postgres/i], ['PgBouncer', /pgbouncer/i], ['MySQL', /mysql/i],
  ['Oracle', /\boracle\b/i], ['SQL Server', /\bsql server\b/i], ['AlwaysOn', /\balways\s?on\b/i],
  ['MongoDB', /mongodb/i], ['Elasticsearch', /elasticsearch/i], ['DynamoDB', /dynamodb/i],
  ['Redis', /\bredis\b/i], ['Kafka', /kafka/i], ['RabbitMQ', /rabbitmq/i],
  ['ClickHouse', /clickhouse/i], ['Snowflake', /snowflake/i], ['BigQuery', /bigquery/i],
  ['Databricks', /databricks/i], ['Spark', /\bspark\b/i], ['Airflow', /\bairflow\b/i], ['dbt', /\bdbt\b/i],
  ['Kubernetes', /kubernetes|\bk8s\b/i], ['Docker', /docker/i], ['Helm', /\bhelm\b/i],
  ['Istio', /\bistio\b/i], ['Envoy', /\benvoy\b/i], ['Nginx', /\bnginx\b/i], ['HAProxy', /haproxy/i],
  ['AWS', /\baws\b/i], ['GCP', /\bgcp\b|google cloud/i], ['Azure', /\bazure\b/i],
  ['Terraform', /terraform/i], ['Ansible', /\bansible\b/i], ['Vault', /\bvault\b/i],
  ['Jenkins', /\bjenkins\b/i], ['GitHub Actions', /github actions/i], ['GitLab CI', /gitlab ci/i],
  ['CI/CD', /\bci\/cd\b/i], ['Linux', /\blinux\b/i], ['eBPF', /\bebpf\b/i],
  ['Juniper', /\bjuniper\b/i], ['Cisco', /\bcisco\b/i], ['Arista', /\barista\b/i],
  ['DWDM', /\bdwdm\b/i], ['BGP', /\bbgp\b/i], ['OSPF', /\bospf\b/i], ['MPLS', /\bmpls\b/i],
  ['Optical Networking', /optical networking/i], ['Fiber Optics', /fiber optics?/i],
  ['TCP/IP', /\btcp\/ip\b/i], ['SNMP', /\bsnmp\b/i], ['DNS', /\bdns\b/i], ['Networking', /\bnetworking\b/i],
  ['Prometheus', /prometheus/i], ['Grafana', /grafana/i], ['Datadog', /datadog/i],
  ['Splunk', /\bsplunk\b/i], ['OpenTelemetry', /opentelemetry/i],
  ['IAM', /\biam\b/i], ['OAuth', /\boauth\b/i], ['SSO', /\bsso\b/i],
  ['Zero Trust', /zero[- ]trust/i], ['SOC2', /\bsoc[\s-]?2\b/i], ['ISO 27001', /\biso[\s-]?27001\b/i],
  ['SAP', /\bsap\b/i], ['Salesforce', /salesforce/i], ['Stripe', /\bstripe\b/i],
  ['gRPC', /grpc/i], ['GraphQL', /graphql/i], ['REST', /\brest\b/i],
  ['Microservices', /microservices?/i], ['Distributed Systems', /distributed systems?/i],
  ['RAG', /\brag\b|retrieval[- ]augmented/i], ['LLM Evals', /\bevals?\b|evaluation/i],
  ['LLM', /\bllms?\b|large language model/i], ['pgvector', /pgvector|vector (database|search)/i],
  ['Machine Learning', /machine learning|\bml\b/i], ['PyTorch', /pytorch/i],
  ['TensorFlow', /tensorflow/i], ['SQL', /\bsql\b/i],
  ['Blockchain', /blockchain/i], ['Solidity', /solidity/i], ['Web3', /\bweb3\b/i],
  ['Smart Contracts', /smart contracts?/i], ['Ethereum', /ethereum/i],
];

const REQ_ACRONYM_STOPWORDS = new Set(
  'US UK EU SG APAC EMEA CEO CTO CFO COO API URL FAQ UTC EST PST SGD USD EUR GBP HR IT AI ML QA UI UX VP OKR KPI NDA SLA B2B B2C SAAS USA NYC SF AU CA DE FR JP KR IN NZ HK UAE KSA HQ ID PR CV JD PTO WFH OT EEO ADA DEI BS MS BA MA MBA PHD CS EE CE PM EM IC SRE ROI AND THE FOR WITH NOT ALL ANY OUR YOU ARE HAS CAN WILL MUST HAVE PLUS FULL TIME PART ROLE TEAM WORK YEAR YRS MIN MAX HIGH GOOD NICE BEST ONLY ALSO VERY EVEN FROM THAT THIS YOUR SUCH MORE BOTH NOTE ABOUT APPLY BONUS EQUAL'.split(' '),
);
const REQ_HEADER_RE = /\b(?:(?:requirements?|qualifications?|skills?)\s*[:\-–]|(?:required|minimum|basic|preferred)\s+(?:qualifications?|requirements?|skills?)\b|must[- ]haves?\b|experience with\b)/gi;
const REQ_SECTION_END_RE = /^(?:benefits|about us|about the company|compensation|what we offer|equal opportunity|perks|who we are)\b\s*[:\-–]?/i;
const NON_WORKMODE_HYBRID_RE = /\bhybrid\b(?!\s+(?:cloud|infrastructure|architecture|environment|database|system|platform|network|data|ai|ml|storage))/i;
const NON_WORKMODE_REMOTE_RE = /\bremote\b(?!\s+(?:troubleshooting|support|teams?|access|desktop|management|monitoring|sessions?|diagnostics?|endpoint|office|offices|workforce))/i;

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

function collectAcronymsFromSegment(segment: string, seen: Set<string>, out: string[]): void {
  const tokens = segment.match(/\b[A-Z][A-Z0-9]{1,5}\b/g) ?? [];
  for (const tok of tokens) {
    const key = tok.toLowerCase();
    if (REQ_ACRONYM_STOPWORDS.has(tok) || seen.has(key)) continue;
    seen.add(key);
    out.push(tok);
  }
}

export function extractRequirementAcronyms(text: string, exclude: ReadonlySet<string> = new Set()): string[] {
  const seen = new Set(exclude);
  const out: string[] = [];
  const lines = text.split(/\r?\n/);
  let inReqSection = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) { inReqSection = false; continue; }
    const headerMatches = [...line.matchAll(REQ_HEADER_RE)];
    if (headerMatches.length > 0) {
      inReqSection = true;
      for (const m of headerMatches) {
        if (m.index !== undefined) collectAcronymsFromSegment(line.slice(m.index, m.index + 260), seen, out);
      }
      continue;
    }
    if (REQ_SECTION_END_RE.test(line)) { inReqSection = false; continue; }
    if (inReqSection) collectAcronymsFromSegment(line, seen, out);
  }
  return out;
}

export function extractSkills(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const [name, re] of SKILL_VOCAB) {
    if (re.test(text) && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      out.push(name);
    }
  }
  return [...out, ...extractRequirementAcronyms(text, seen)];
}

export function inferCountry(location: string): string {
  for (const [code, re] of COUNTRY_RULES) if (re.test(location)) return code;
  return 'Other';
}

export function inferWorkModeEvidence(location: string, hint: string): PostingEvidence['workMode'] {
  const joined = `${location} ${hint}`.trim();
  if (!joined) return 'unknown';
  if (/\b(on[- ]?site|in[- ]office|in[- ]person)\b/i.test(joined)) return 'onsite';
  if (NON_WORKMODE_HYBRID_RE.test(joined)) return 'hybrid';
  if (NON_WORKMODE_REMOTE_RE.test(joined)) return 'remote';
  return 'unknown';
}

export function inferWorkMode(location: string, hint: string): LiveJobDto['workMode'] {
  return toLegacyWorkMode(inferWorkModeEvidence(location, hint));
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
  provider: LiveAtsProvider; boardSlug?: string | undefined; externalId: string; url: string;
  applyUrl?: string | null | undefined; checkedAt?: string | null | undefined;
  workMode: PostingEvidence['workMode']; location: string; text: string; publishedAt: string | null;
}): PostingEvidence {
  const countryCodes = extractCountryCodes(input.location);
  const sponsorship = inferSponsorshipEvidence(input.text);
  return {
    sourceKind: 'official_ats',
    postingKey: computePostingKey({ provider: input.provider, ...(input.boardSlug ? { board: input.boardSlug } : {}), postingId: input.externalId, url: input.url }),
    applyUrl: input.applyUrl ?? input.url, checkedAt: input.checkedAt ?? null, publication: 'listed',
    workMode: input.workMode, countryCodes, remoteEligibility: inferRemoteEligibility(input.location, input.workMode, input.text),
    sponsorship, salary: null, publishedAt: input.publishedAt,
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
  const rawSafeText = sanitizeAndGuardPosting(input.text).cleanedText;
  const safeText = rawSafeText.replace(/\s+/g, ' ').trim();
  const postedDaysAgo = parsePostedDaysAgo(input.postedAt, input.now);
  const evidenceMode = input.workModeOverride ?? inferWorkModeEvidence(safeLocation, input.workplaceHint);
  const posting = buildOfficialPostingEvidence({ provider: input.provider, boardSlug: input.boardSlug, externalId: input.externalId, url: input.url, applyUrl: input.applyUrl, checkedAt: input.checkedAt ?? new Date(input.now).toISOString(), workMode: evidenceMode, location: safeLocation, text: `${safeTitle} ${safeText}`, publishedAt: resolvePublishedIso(input.postedAt) });
  return {
    id: `live-${input.provider.toLowerCase()}-${input.company.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${input.externalId}`,
    title: safeTitle, company: input.company, location: safeLocation || 'Not specified', countryCode: inferCountry(safeLocation),
    workMode: toLegacyWorkMode(evidenceMode), atsProvider: input.provider, sourceUrl: input.url, summary: safeText.slice(0, 520),
    skills: extractSkills(`${safeTitle}\n${rawSafeText}`), visaFriendly: posting.sponsorship === 'offered', postedAgo: postedAgoLabel(input.postedAt, input.now),
    ...(postedDaysAgo !== undefined ? { postedDaysAgo, isFresh: postedDaysAgo <= 7 } : {}), posting,
  };
}
