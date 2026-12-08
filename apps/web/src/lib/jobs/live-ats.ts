import { fetchPublicAggregators } from './live-aggregators';
import { LIVE_BOARDS, parseCustomBoardsParam, selectBoardsForQuery, type BoardSpec } from './live-boards-catalog';
import { buildDto, extractSkills, inferCountry, inferVisaFriendly, inferWorkMode, postedAgoLabel, stripHtml } from './live-normalize';
import type { CustomBoardSpec, IndustryVertical, LiveBoardStatus, LiveJobDto, LiveJobsResponse } from './live-types';

export { LIVE_BOARDS, parseCustomBoardsParam, selectBoardsForQuery, type BoardSpec };

export interface GetLiveJobsOptions {
  readonly force?: boolean;
  readonly vertical?: IndustryVertical;
  readonly q?: string;
  readonly customBoards?: readonly CustomBoardSpec[];
  readonly includeAggregators?: boolean;
}

const PER_BOARD_CAP = 20;
const BATCH_SIZE = 18;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;
const FETCH_TIMEOUT_MS = 8500;
const USER_AGENT = 'JobsAutopilotBot/1.0 (+https://jobsautopilot.co/bot)';

type Row = Record<string, unknown>;
type DtoFields = {
  externalId: string; title: string; location: string; url: string; text: string;
  postedAt: string | number | null | undefined; workplaceHint: string; now: number;
};

const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x): x is Row => typeof x === 'object' && x !== null) : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

function boardUrl(spec: BoardSpec): string {
  if (spec.provider === 'Greenhouse') return `https://boards-api.greenhouse.io/v1/boards/${spec.slug}/jobs?content=true`;
  if (spec.provider === 'Lever') return `https://${spec.leverRegion === 'eu' ? 'api.eu.lever.co' : 'api.lever.co'}/v0/postings/${spec.slug}?mode=json`;
  if (spec.provider === 'SmartRecruiters') return `https://api.smartrecruiters.com/v1/companies/${spec.slug}/postings?limit=100`;
  if (spec.provider === 'Recruitee') return `https://${spec.slug}.recruitee.com/api/offers/`;
  return `https://api.ashbyhq.com/posting-api/job-board/${spec.slug}`;
}

function srLocation(row: Row): string {
  const loc = (row.location as Row | undefined) ?? {};
  return str(loc.fullLocation) || [str(loc.city), str(loc.region), str(loc.country)].filter(Boolean).join(', ');
}

function srText(jobAd: unknown): string {
  const ad = (jobAd as Row | undefined) ?? {};
  const sections = rows(ad.sections);
  return sections.length > 0 ? sections.map((s) => stripHtml(str(s.text))).filter(Boolean).join('\n') : stripHtml(str(ad.text));
}

function mapDto(spec: BoardSpec, fields: DtoFields): LiveJobDto | null {
  const dto = buildDto({ provider: spec.provider, company: spec.company, ...fields });
  if (dto) return { ...dto, industryVertical: spec.vertical };
  if (spec.vertical === 'software_ai' || !fields.url.startsWith('https://') || !fields.title.trim()) return null;
  const slug = spec.company.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return {
    id: `live-${spec.provider.toLowerCase()}-${slug}-${fields.externalId}`,
    title: fields.title.trim(),
    company: spec.company,
    location: fields.location.trim() || 'Not specified',
    countryCode: inferCountry(fields.location),
    workMode: inferWorkMode(fields.location, fields.workplaceHint),
    atsProvider: spec.provider,
    sourceUrl: fields.url,
    summary: fields.text.slice(0, 520),
    skills: extractSkills(`${fields.title} ${fields.text}`),
    visaFriendly: inferVisaFriendly(fields.text),
    postedAgo: postedAgoLabel(fields.postedAt, fields.now),
    industryVertical: spec.vertical,
  };
}

function parseGreenhouse(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).jobs).flatMap((job) => {
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.title), location: str((job.location as Row | undefined)?.name),
      url: str(job.absolute_url), text: stripHtml(str(job.content)), postedAt: str(job.updated_at), workplaceHint: '', now,
    });
    return d ? [d] : [];
  });
}

function parseLever(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows(body).flatMap((job) => {
    const cats = (job.categories as Row | undefined) ?? {};
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.text), location: str(cats.location), url: str(job.hostedUrl),
      text: str(job.descriptionPlain), postedAt: typeof job.createdAt === 'number' ? job.createdAt : null,
      workplaceHint: str(job.workplaceType), now,
    });
    return d ? [d] : [];
  });
}

function parseAshby(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).jobs).flatMap((job) => {
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.title), location: str(job.location), url: str(job.jobUrl),
      text: str(job.descriptionPlain), postedAt: str(job.publishedAt),
      workplaceHint: job.isRemote === true ? 'remote' : str(job.workplaceType), now,
    });
    return d ? [d] : [];
  });
}

function parseSmartRecruiters(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).content).flatMap((job) => {
    const jobId = str(job.id);
    const url = str(job.ref) || `https://jobs.smartrecruiters.com/${spec.slug}/${jobId}`;
    const d = mapDto(spec, {
      externalId: jobId, title: str(job.name), location: srLocation(job), url, text: srText(job.jobAd),
      postedAt: str(job.releasedDate), workplaceHint: '', now,
    });
    return d ? [d] : [];
  });
}

function parseRecruitee(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).offers).flatMap((job) => {
    const loc = str(job.location) || [str(job.city), str(job.country)].filter(Boolean).join(', ');
    const url = str(job.careers_apply_url) || str(job.careers_url);
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.title), location: loc, url, text: stripHtml(str(job.description)),
      postedAt: str(job.updated_at) || str(job.published_at), workplaceHint: '', now,
    });
    return d ? [d] : [];
  });
}

function parseBoard(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  if (spec.provider === 'Greenhouse') return parseGreenhouse(spec, body, now);
  if (spec.provider === 'Lever') return parseLever(spec, body, now);
  if (spec.provider === 'Ashby') return parseAshby(spec, body, now);
  if (spec.provider === 'SmartRecruiters') return parseSmartRecruiters(spec, body, now);
  return parseRecruitee(spec, body, now);
}

async function fetchBoard(spec: BoardSpec, now: number): Promise<{ status: LiveBoardStatus; jobs: LiveJobDto[] }> {
  try {
    const res = await fetch(boardUrl(spec), {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: 'error',
    });
    if (!res.ok) return { status: { company: spec.company, ok: false, count: 0 }, jobs: [] };
    const jobs = parseBoard(spec, await res.json(), now).slice(0, PER_BOARD_CAP);
    return { status: { company: spec.company, ok: true, count: jobs.length }, jobs };
  } catch {
    return { status: { company: spec.company, ok: false, count: 0 }, jobs: [] };
  }
}

function dedupeAndFilter(jobs: LiveJobDto[], q: string): LiveJobDto[] {
  const seen = new Set<string>();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return jobs.filter((job) => {
    if (seen.has(job.id)) return false;
    seen.add(job.id);
    if (terms.length === 0) return true;
    const hay = `${job.title} ${job.company} ${job.location} ${job.summary} ${job.skills.join(' ')}`.toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
}

const cache = new Map<string, { at: number; value: LiveJobsResponse }>();

export function clearLiveJobsCache(): void {
  cache.clear();
}

export async function getLiveJobs(options: GetLiveJobsOptions | boolean = false): Promise<LiveJobsResponse> {
  const opts: GetLiveJobsOptions = typeof options === 'boolean' ? { force: options } : options;
  const vertical = opts.vertical ?? 'all';
  const q = (opts.q ?? '').trim();
  const customBoards = opts.customBoards ?? [];
  const customKey = customBoards.map((c) => `${c.provider}:${c.slug.toLowerCase()}`).sort().join(',');
  const cacheKey = `${vertical}:${q.toLowerCase()}:${customKey}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (!opts.force && cached && now - cached.at < CACHE_TTL_MS) return cached.value;

  const boardsToPoll = selectBoardsForQuery(vertical, customBoards, BATCH_SIZE);
  const [boardResults, aggJobs] = await Promise.all([
    Promise.all(boardsToPoll.map((spec) => fetchBoard(spec, now))),
    opts.includeAggregators === false ? Promise.resolve([]) : fetchPublicAggregators(q, vertical),
  ]);
  const jobs = dedupeAndFilter([...boardResults.flatMap((r) => r.jobs), ...aggJobs], q);
  const value: LiveJobsResponse = {
    ok: jobs.length > 0, fetchedAt: new Date(now).toISOString(),
    boards: boardResults.map((r) => r.status), jobs, vertical, totalCatalogBoards: LIVE_BOARDS.length,
  };
  if (value.ok) {
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.set(cacheKey, { at: now, value });
  }
  return value;
}
