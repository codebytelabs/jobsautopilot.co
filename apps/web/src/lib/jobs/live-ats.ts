import type { PostingEvidence } from '@ja/core/types';
import { fetchPublicAggregators } from './live-aggregators';
import { LIVE_BOARDS, parseCustomBoardsParam, selectBoardsForQuery, type BoardSpec } from './live-boards-catalog';
import {
  computeVerticalCounts,
  normalizeMaxAgeDays,
  purgeStaleJobs,
  sortAndDiversifyJobs,
} from './live-freshness';
import { buildDto, stripHtml } from './live-normalize';
import type { CustomBoardSpec, IndustryVertical, LiveBoardStatus, LiveJobDto, LiveJobsResponse } from './live-types';
import {
  computePostingKey,
  parseAshbyWorkMode,
  preferTrustedJobRecord,
} from './posting-evidence';

export { LIVE_BOARDS, parseCustomBoardsParam, selectBoardsForQuery, type BoardSpec };

export interface GetLiveJobsOptions {
  readonly force?: boolean;
  readonly vertical?: IndustryVertical;
  readonly q?: string;
  readonly customBoards?: readonly CustomBoardSpec[];
  readonly includeAggregators?: boolean;
  readonly maxAgeDays?: number;
}

const PER_BOARD_CAP = 20;
const BATCH_SIZE = 18;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;
const FETCH_TIMEOUT_MS = 4500;
const USER_AGENT = 'JobsAutopilotBot/1.0 (+https://jobsautopilot.co/bot)';

type Row = Record<string, unknown>;
type DtoFields = {
  externalId: string; title: string; location: string; url: string; text: string;
  postedAt: string | number | null | undefined; workplaceHint: string; now: number;
  applyUrl?: string | null; workModeOverride?: PostingEvidence['workMode'];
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
  const dto = buildDto({
    provider: spec.provider,
    company: spec.company,
    boardSlug: spec.slug,
    checkedAt: new Date(fields.now).toISOString(),
    ...fields,
    allowAnyRole: spec.vertical !== 'software_ai',
  });
  return dto ? { ...dto, industryVertical: spec.vertical } : null;
}

function parseGreenhouse(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).jobs).flatMap((job) => {
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.title), location: str((job.location as Row | undefined)?.name),
      url: str(job.absolute_url), text: stripHtml(str(job.content)),
      postedAt: str(job.updated_at) || str(job.first_published), workplaceHint: '', now,
    });
    return d ? [d] : [];
  });
}

function parseLever(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows(body).flatMap((job) => {
    const cats = (job.categories as Row | undefined) ?? {};
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.text), location: str(cats.location), url: str(job.hostedUrl),
      text: str(job.descriptionPlain),
      postedAt: typeof job.createdAt === 'number' ? job.createdAt : str(job.createdAt) || null,
      workplaceHint: str(job.workplaceType), now,
    });
    return d ? [d] : [];
  });
}

function parseAshby(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).jobs).flatMap((job) => {
    const applyUrl = str(job.applyUrl) || str(job.jobUrl) || null;
    const url = str(job.jobUrl) || applyUrl || '';
    const workModeOverride = parseAshbyWorkMode(job.workplaceType);
    const d = mapDto(spec, {
      externalId: str(job.id), title: str(job.title), location: str(job.location), url,
      text: str(job.descriptionPlain),
      postedAt: str(job.publishedAt) || str(job.updatedAt) || str(job.createdAt),
      workplaceHint: str(job.workplaceType), workModeOverride, applyUrl, now,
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
      postedAt: str(job.releasedDate) || str(job.createdOn), workplaceHint: '', now,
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
      postedAt: str(job.updated_at) || str(job.published_at) || str(job.created_at), workplaceHint: '', now,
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
    const jobs = parseBoard(spec, await res.json(), now);
    return { status: { company: spec.company, ok: true, count: jobs.length }, jobs };
  } catch {
    return { status: { company: spec.company, ok: false, count: 0 }, jobs: [] };
  }
}

function dedupeAndFilter(jobs: LiveJobDto[], q: string): LiveJobDto[] {
  const byKey = new Map<string, LiveJobDto>();
  for (const job of jobs) {
    const key = job.posting?.postingKey ?? computePostingKey({ url: job.sourceUrl, company: job.company, title: job.title, location: job.location, text: job.summary });
    const existing = byKey.get(key);
    byKey.set(key, existing ? preferTrustedJobRecord(existing, job) : job);
  }
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return [...byKey.values()].filter((job) => {
    if (terms.length === 0) return true;
    const hay = `${job.title} ${job.company} ${job.location} ${job.summary} ${job.skills.join(' ')}`.toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
}

const cache = new Map<string, { at: number; value: LiveJobsResponse }>();

export function clearLiveJobsCache(): void {
  cache.clear();
}

function buildBoardStatuses(
  boardResults: readonly { status: LiveBoardStatus }[],
  jobs: readonly LiveJobDto[],
): LiveBoardStatus[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    counts.set(job.company, (counts.get(job.company) ?? 0) + 1);
  }
  return boardResults.map(({ status }) => ({
    company: status.company,
    ok: status.ok,
    count: status.ok ? (counts.get(status.company) ?? 0) : 0,
  }));
}

export async function getLiveJobs(options: GetLiveJobsOptions | boolean = false): Promise<LiveJobsResponse> {
  const opts: GetLiveJobsOptions = typeof options === 'boolean' ? { force: options } : options;
  const vertical = opts.vertical ?? 'all';
  const q = (opts.q ?? '').trim();
  const maxAgeDays = normalizeMaxAgeDays(opts.maxAgeDays);
  const customBoards = opts.customBoards ?? [];
  const customKey = customBoards.map((c) => `${c.provider}:${c.slug.toLowerCase()}`).sort().join(',');
  const cacheKey = `${vertical}:${q.toLowerCase()}:${maxAgeDays}:${customKey}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (!opts.force && cached && now - cached.at < CACHE_TTL_MS) return cached.value;

  const boardsToPoll = selectBoardsForQuery(vertical, customBoards, BATCH_SIZE);
  const [boardResults, aggJobs] = await Promise.all([
    Promise.all(boardsToPoll.map((spec) => fetchBoard(spec, now))),
    opts.includeAggregators === false ? Promise.resolve([]) : fetchPublicAggregators(q, vertical),
  ]);
  const matched = dedupeAndFilter([...boardResults.flatMap((r) => r.jobs), ...aggJobs], q);
  const { kept, staleFilteredCount } = purgeStaleJobs(matched, maxAgeDays, now);
  const jobs = sortAndDiversifyJobs(kept, PER_BOARD_CAP);
  const value: LiveJobsResponse = {
    ok: jobs.length > 0, fetchedAt: new Date(now).toISOString(),
    boards: buildBoardStatuses(boardResults, jobs), jobs, vertical,
    totalCatalogBoards: LIVE_BOARDS.length, freshCount: jobs.filter((j) => j.isFresh === true).length,
    staleFilteredCount, maxAgeDays, verticalCounts: computeVerticalCounts(jobs),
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
