import { extractSkills, stripHtml } from './live-normalize';

export interface ImportedJobFields {
  title: string;
  company: string;
  location: string;
  description: string;
  atsProvider: 'Greenhouse' | 'Lever' | 'Ashby';
}

const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/;

type AtsTarget =
  | { provider: 'Greenhouse'; slug: string; jobId: string }
  | { provider: 'Lever'; slug: string; jobId: string }
  | { provider: 'Ashby'; slug: string; jobId: string };

export function parseAllowedAtsUrl(rawUrl: string): AtsTarget | null {
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  if ((host === 'boards.greenhouse.io' || host === 'job-boards.greenhouse.io') && parts.length >= 3 && parts[1] === 'jobs') {
    const [slug, , jobId] = parts;
    return slug && jobId && SLUG_RE.test(slug) && SLUG_RE.test(jobId) ? { provider: 'Greenhouse', slug, jobId } : null;
  }
  if (host === 'jobs.lever.co' && parts.length >= 2) {
    const [slug, jobId] = parts;
    return slug && jobId && SLUG_RE.test(slug) && SLUG_RE.test(jobId) ? { provider: 'Lever', slug, jobId } : null;
  }
  if (host === 'jobs.ashbyhq.com' && parts.length >= 2) {
    const [slug, jobId] = parts;
    return slug && jobId && SLUG_RE.test(slug) && SLUG_RE.test(jobId) ? { provider: 'Ashby', slug, jobId } : null;
  }
  return null;
}

function formatCompany(slug: string): string {
  return slug.split(/[-_]+/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

async function fetchJson(endpoint: string): Promise<Record<string, unknown> | null> {
  const res = await fetch(endpoint, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000), redirect: 'error' });
  if (!res.ok) return null;
  return (await res.json()) as Record<string, unknown>;
}

export async function resolvePublicJobFromUrl(rawUrl: string): Promise<ImportedJobFields | null> {
  const target = parseAllowedAtsUrl(rawUrl);
  if (!target) return null;
  const company = formatCompany(target.slug);

  if (target.provider === 'Greenhouse') {
    const data = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${target.slug}/jobs/${target.jobId}?content=true`);
    if (!data) return null;
    const loc = (data.location as Record<string, unknown> | undefined)?.name;
    const text = stripHtml(str(data.content));
    const skills = extractSkills(`${str(data.title)} ${text}`);
    return { title: str(data.title) || 'Engineer', company, location: str(loc) || 'Remote', description: `${skills.join(', ')} — ${text.slice(0, 420)}`, atsProvider: 'Greenhouse' };
  }
  if (target.provider === 'Lever') {
    const data = await fetchJson(`https://api.lever.co/v0/postings/${target.slug}/${target.jobId}`);
    if (!data) return null;
    const cats = (data.categories as Record<string, unknown> | undefined) ?? {};
    const text = str(data.descriptionPlain) || stripHtml(str(data.description));
    return { title: str(data.text) || 'Engineer', company, location: str(cats.location) || 'Remote', description: text.slice(0, 460), atsProvider: 'Lever' };
  }
  const board = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${target.slug}`);
  const jobs = Array.isArray(board?.jobs) ? (board.jobs as Record<string, unknown>[]) : [];
  const match = jobs.find((j) => str(j.id) === target.jobId || str(j.jobUrl).includes(target.jobId));
  if (!match) return null;
  return { title: str(match.title) || 'Engineer', company, location: str(match.location) || 'Remote', description: str(match.descriptionPlain).slice(0, 460), atsProvider: 'Ashby' };
}
