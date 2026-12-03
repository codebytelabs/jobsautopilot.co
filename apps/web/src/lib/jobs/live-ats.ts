import { buildDto, stripHtml } from './live-normalize';
import type { LiveAtsProvider, LiveBoardStatus, LiveJobDto, LiveJobsResponse } from './live-types';

export interface BoardSpec {
  company: string;
  provider: LiveAtsProvider;
  slug: string;
}

export const LIVE_BOARDS: readonly BoardSpec[] = [
  { company: 'Stripe', provider: 'Greenhouse', slug: 'stripe' },
  { company: 'Cloudflare', provider: 'Greenhouse', slug: 'cloudflare' },
  { company: 'Datadog', provider: 'Greenhouse', slug: 'datadog' },
  { company: 'Figma', provider: 'Greenhouse', slug: 'figma' },
  { company: 'Anthropic', provider: 'Greenhouse', slug: 'anthropic' },
  { company: 'Databricks', provider: 'Greenhouse', slug: 'databricks' },
  { company: 'Airbnb', provider: 'Greenhouse', slug: 'airbnb' },
  { company: 'Palantir', provider: 'Lever', slug: 'palantir' },
  { company: 'Spotify', provider: 'Lever', slug: 'spotify' },
  { company: 'Linear', provider: 'Ashby', slug: 'linear' },
  { company: 'Ramp', provider: 'Ashby', slug: 'ramp' },
  { company: 'OpenAI', provider: 'Ashby', slug: 'openai' },
  { company: 'Notion', provider: 'Ashby', slug: 'notion' },
  { company: 'Supabase', provider: 'Ashby', slug: 'supabase' },
];

const PER_BOARD_CAP = 20;
const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 9000;
const USER_AGENT = 'JobsAutopilotBot/1.0 (+https://jobsautopilot.co/bot)';

type Row = Record<string, unknown>;

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((v): v is Row => typeof v === 'object' && v !== null) : [];
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
}

function boardUrl(spec: BoardSpec): string {
  if (spec.provider === 'Greenhouse') return `https://boards-api.greenhouse.io/v1/boards/${spec.slug}/jobs?content=true`;
  if (spec.provider === 'Lever') return `https://api.lever.co/v0/postings/${spec.slug}?mode=json`;
  return `https://api.ashbyhq.com/posting-api/job-board/${spec.slug}`;
}

function parseGreenhouse(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  const list = rows((body as Row).jobs);
  return list.flatMap((job) => {
    const location = str((job.location as Row | undefined)?.name);
    const dto = buildDto({
      provider: spec.provider, company: spec.company, externalId: str(job.id), title: str(job.title),
      location, url: str(job.absolute_url), text: stripHtml(str(job.content)),
      postedAt: str(job.updated_at), workplaceHint: '', now,
    });
    return dto ? [dto] : [];
  });
}

function parseLever(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows(body).flatMap((job) => {
    const cats = (job.categories as Row | undefined) ?? {};
    const dto = buildDto({
      provider: spec.provider, company: spec.company, externalId: str(job.id), title: str(job.text),
      location: str(cats.location), url: str(job.hostedUrl), text: str(job.descriptionPlain),
      postedAt: typeof job.createdAt === 'number' ? job.createdAt : null, workplaceHint: str(job.workplaceType), now,
    });
    return dto ? [dto] : [];
  });
}

function parseAshby(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  return rows((body as Row).jobs).flatMap((job) => {
    const dto = buildDto({
      provider: spec.provider, company: spec.company, externalId: str(job.id), title: str(job.title),
      location: str(job.location), url: str(job.jobUrl), text: str(job.descriptionPlain),
      postedAt: str(job.publishedAt), workplaceHint: job.isRemote === true ? 'remote' : str(job.workplaceType), now,
    });
    return dto ? [dto] : [];
  });
}

function parseBoard(spec: BoardSpec, body: unknown, now: number): LiveJobDto[] {
  if (spec.provider === 'Greenhouse') return parseGreenhouse(spec, body, now);
  if (spec.provider === 'Lever') return parseLever(spec, body, now);
  return parseAshby(spec, body, now);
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

let cache: { at: number; value: LiveJobsResponse } | null = null;

export async function getLiveJobs(force = false): Promise<LiveJobsResponse> {
  const now = Date.now();
  if (!force && cache && now - cache.at < CACHE_TTL_MS) return cache.value;
  const results = await Promise.all(LIVE_BOARDS.map((spec) => fetchBoard(spec, now)));
  const jobs = results.flatMap((r) => r.jobs);
  const value: LiveJobsResponse = {
    ok: jobs.length > 0,
    fetchedAt: new Date(now).toISOString(),
    boards: results.map((r) => r.status),
    jobs,
  };
  if (value.ok) cache = { at: now, value };
  return value;
}
