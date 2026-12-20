import type { PostingEvidence } from '@ja/core/types';
import {
  extractSkills,
  inferCountry,
  inferWorkMode,
  parsePostedDaysAgo,
  postedAgoLabel,
  stripHtml,
} from './live-normalize';
import type { IndustryVertical, LiveJobDto, NonAllVertical } from './live-types';
import {
  computePostingKey,
  extractCountryCodes,
  inferRemoteEligibility,
  inferSponsorshipEvidence,
} from './posting-evidence';

type Row = Record<string, unknown>;
const AGG_TIMEOUT_MS = 4500;
const USER_AGENT = 'JobsAutopilotBot/1.0 (+https://jobsautopilot.co/bot)';

function str(value: unknown): string {
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((v): v is Row => typeof v === 'object' && v !== null) : [];
}

function inferVertical(text: string): NonAllVertical {
  const lower = text.toLowerCase();
  if (/fintech|finance|bank|payment|accounting|crypto|trading/.test(lower)) return 'finance_fintech';
  if (/design|ux|ui|product (manager|owner|lead|designer|analyst)|figma|creative/.test(lower)) return 'product_design';
  if (/marketing|seo|content|growth|media|social|brand/.test(lower)) return 'marketing_media';
  if (/operations|supply|logistics|procurement|fulfillment|revops|business ops|program manager/.test(lower)) {
    return 'operations_logistics';
  }
  if (/health|bio|clinical|medical|pharma|patient/.test(lower)) return 'healthcare_biotech';
  if (/climate|energy|solar|carbon|sustainability|ev\b/.test(lower)) return 'climate_energy';
  if (/engineer|developer|software|data|devops|\bdba\b|database|infrastructure|\bsre\b|sysadmin|\bai\b|\bml\b|cloud|security/.test(lower)) {
    return 'software_ai';
  }
  return 'global_remote';
}

function resolveIsoPostedAt(postedAt: string | number | null): string | null {
  if (typeof postedAt === 'string' && Number.isFinite(Date.parse(postedAt))) return new Date(Date.parse(postedAt)).toISOString();
  if (typeof postedAt === 'number' && Number.isFinite(postedAt)) return new Date(postedAt).toISOString();
  return null;
}

function buildAggregatorPosting(input: { url: string; company: string; title: string; loc: string; cleanSummary: string; workMode: PostingEvidence['workMode']; sponsorship: PostingEvidence['sponsorship']; publishedAt: string | null; now: number }): PostingEvidence {
  return {
    sourceKind: 'aggregator',
    postingKey: computePostingKey({ url: input.url, company: input.company, title: input.title, location: input.loc, text: input.cleanSummary }),
    applyUrl: input.url,
    checkedAt: new Date(input.now).toISOString(),
    publication: 'listed',
    workMode: input.workMode,
    countryCodes: extractCountryCodes(input.loc),
    remoteEligibility: inferRemoteEligibility(input.loc, input.workMode, input.cleanSummary),
    sponsorship: input.sponsorship,
    salary: null,
    publishedAt: input.publishedAt,
  };
}

function toAggregatorDto(input: {
  source: string; id: string; title: string; company: string; location: string; url: string;
  summary: string; category: string; postedAt: string | number | null; remoteHint: string; now: number;
}): LiveJobDto | null {
  if (!input.url.startsWith('https://') || !input.title.trim() || !input.company.trim()) return null;
  const cleanSummary = stripHtml(input.summary).slice(0, 520);
  const loc = input.location.trim() || 'Remote';
  const postedDaysAgo = parsePostedDaysAgo(input.postedAt, input.now);
  const workMode = inferWorkMode(loc, input.remoteHint);
  const sponsorship = inferSponsorshipEvidence(cleanSummary);
  const posting = buildAggregatorPosting({ url: input.url, company: input.company, title: input.title, loc, cleanSummary, workMode, sponsorship, publishedAt: resolveIsoPostedAt(input.postedAt), now: input.now });
  return {
    id: `live-direct-${input.source}-${input.id}`, title: input.title.trim(), company: input.company.trim(),
    location: loc, countryCode: inferCountry(loc), workMode, atsProvider: 'Direct', sourceUrl: input.url,
    summary: cleanSummary, skills: extractSkills(`${input.title} ${cleanSummary}`), visaFriendly: sponsorship === 'offered',
    postedAgo: postedAgoLabel(input.postedAt, input.now), ...(postedDaysAgo !== undefined ? { postedDaysAgo, isFresh: postedDaysAgo <= 7 } : {}),
    industryVertical: inferVertical(`${input.category} ${input.title}`), posting,
  };
}

async function fetchJsonSafe(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(AGG_TIMEOUT_MS),
      redirect: 'error',
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

async function fetchRemotive(query: string, now: number): Promise<LiveJobDto[]> {
  const qs = query ? `&search=${encodeURIComponent(query)}` : '';
  const body = (await fetchJsonSafe(`https://remotive.com/api/remote-jobs?limit=40${qs}`)) as Row | null;
  if (!body) return [];
  return rows(body.jobs).flatMap((j) => {
    const dto = toAggregatorDto({
      source: 'remotive', id: str(j.id), title: str(j.title), company: str(j.company_name),
      location: str(j.candidate_required_location), url: str(j.url), summary: str(j.description),
      category: str(j.category), postedAt: str(j.publication_date), remoteHint: 'remote', now,
    });
    return dto ? [dto] : [];
  });
}

async function fetchArbeitnow(now: number): Promise<LiveJobDto[]> {
  const body = (await fetchJsonSafe('https://www.arbeitnow.com/api/job-board-api')) as Row | null;
  if (!body) return [];
  return rows(body.data).slice(0, 40).flatMap((j) => {
    const tags = Array.isArray(j.tags) ? j.tags.map(str).join(' ') : '';
    const dto = toAggregatorDto({
      source: 'arbeitnow', id: str(j.slug), title: str(j.title), company: str(j.company_name),
      location: str(j.location), url: str(j.url), summary: str(j.description),
      category: tags, postedAt: typeof j.created_at === 'number' ? j.created_at * 1000 : str(j.created_at) || null,
      remoteHint: j.remote === true ? 'remote' : '', now,
    });
    return dto ? [dto] : [];
  });
}

async function fetchJobicy(query: string, now: number): Promise<LiveJobDto[]> {
  const qs = query ? `&tag=${encodeURIComponent(query)}` : '';
  const body = (await fetchJsonSafe(`https://jobicy.com/api/v2/remote-jobs?count=40${qs}`)) as Row | null;
  if (!body) return [];
  return rows(body.jobs).flatMap((j) => {
    const industry = Array.isArray(j.jobIndustry) ? j.jobIndustry.map(str).join(' ') : str(j.jobIndustry);
    const dto = toAggregatorDto({
      source: 'jobicy', id: str(j.id), title: str(j.jobTitle), company: str(j.companyName),
      location: str(j.jobGeo), url: str(j.url), summary: str(j.jobDescription) || str(j.jobExcerpt),
      category: industry, postedAt: str(j.pubDate), remoteHint: 'remote', now,
    });
    return dto ? [dto] : [];
  });
}

function interleaveFeeds(groups: readonly (readonly LiveJobDto[])[]): LiveJobDto[] {
  const out: LiveJobDto[] = [];
  const maxLen = groups.reduce((max, g) => Math.max(max, g.length), 0);
  for (let i = 0; i < maxLen; i += 1) {
    for (const group of groups) {
      const item = group[i];
      if (item) out.push(item);
    }
  }
  return out;
}

export async function fetchPublicAggregators(query = '', vertical: IndustryVertical = 'all'): Promise<LiveJobDto[]> {
  const now = Date.now();
  const q = query.trim();
  const [remotive, arbeitnow, jobicy] = await Promise.all([
    fetchRemotive(q, now),
    fetchArbeitnow(now),
    fetchJobicy(q, now),
  ]);
  const combined = interleaveFeeds([remotive, arbeitnow, jobicy]);
  return combined.filter((job) => vertical === 'all' || job.industryVertical === vertical).slice(0, 36);
}
