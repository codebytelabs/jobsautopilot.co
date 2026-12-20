import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import type { PostingEvidence } from '@ja/core/types';
import { decodeEntities, extractSkills } from './live-normalize';
import { parseAshbyWorkMode } from './posting-evidence';

export interface ImportedJobFields {
  title: string;
  company: string;
  location: string;
  description: string;
  atsProvider: 'Greenhouse' | 'Lever' | 'Ashby';
  applyUrl?: string | null;
  workMode?: PostingEvidence['workMode'];
  sourceKind?: 'official_ats';
  boardSlug?: string;
  postingId?: string;
  checkedAt?: string;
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
  const res = await fetch(endpoint, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(4500), redirect: 'error' });
  if (!res.ok) return null;
  return (await res.json()) as Record<string, unknown>;
}

function cleanCareerText(raw: string, mode?: 'html' | 'text'): string {
  const input = mode === 'html' ? decodeEntities(raw) : raw;
  return sanitizeAndGuardPosting(input, mode).cleanedText.replace(/\s+/g, ' ').trim();
}

async function resolveGreenhouseJob(target: { slug: string; jobId: string }, company: string, rawUrl: string, nowIso: string): Promise<ImportedJobFields | null> {
  const data = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${target.slug}/jobs/${target.jobId}?content=true`);
  if (!data) return null;
  const loc = (data.location as Record<string, unknown> | undefined)?.name;
  const title = cleanCareerText(str(data.title), 'text') || 'Engineer';
  const text = cleanCareerText(str(data.content), 'html');
  const skills = extractSkills(`${title} ${text}`);
  return { title, company, location: cleanCareerText(str(loc), 'text') || '', description: `${skills.join(', ')} — ${text.slice(0, 420)}`, atsProvider: 'Greenhouse', applyUrl: str(data.absolute_url) || rawUrl, sourceKind: 'official_ats', boardSlug: target.slug, postingId: target.jobId, checkedAt: nowIso };
}

async function resolveLeverJob(target: { slug: string; jobId: string }, company: string, rawUrl: string, nowIso: string): Promise<ImportedJobFields | null> {
  const data = await fetchJson(`https://api.lever.co/v0/postings/${target.slug}/${target.jobId}`);
  if (!data) return null;
  const cats = (data.categories as Record<string, unknown> | undefined) ?? {};
  const plain = str(data.descriptionPlain);
  const text = plain ? cleanCareerText(plain, 'text') : cleanCareerText(str(data.description), 'html');
  return { title: cleanCareerText(str(data.text), 'text') || 'Engineer', company, location: cleanCareerText(str(cats.location), 'text') || '', description: text.slice(0, 460), atsProvider: 'Lever', applyUrl: str(data.hostedUrl) || rawUrl, workMode: parseAshbyWorkMode(str(data.workplaceType)), sourceKind: 'official_ats', boardSlug: target.slug, postingId: target.jobId, checkedAt: nowIso };
}

export async function resolvePublicJobFromUrl(rawUrl: string): Promise<ImportedJobFields | null> {
  const target = parseAllowedAtsUrl(rawUrl);
  if (!target) return null;
  const company = formatCompany(target.slug);
  const nowIso = new Date().toISOString();
  if (target.provider === 'Greenhouse') return resolveGreenhouseJob(target, company, rawUrl, nowIso);
  if (target.provider === 'Lever') return resolveLeverJob(target, company, rawUrl, nowIso);
  const board = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${target.slug}`);
  const jobs = Array.isArray(board?.jobs) ? (board.jobs as Record<string, unknown>[]) : [];
  const match = jobs.find((j) => str(j.id) === target.jobId || str(j.jobUrl).includes(target.jobId));
  if (!match) return null;
  return { title: cleanCareerText(str(match.title), 'text') || 'Engineer', company, location: cleanCareerText(str(match.location), 'text') || '', description: cleanCareerText(str(match.descriptionPlain), 'text').slice(0, 460), atsProvider: 'Ashby', applyUrl: str(match.applyUrl) || str(match.jobUrl) || rawUrl, workMode: parseAshbyWorkMode(match.workplaceType), sourceKind: 'official_ats', boardSlug: target.slug, postingId: target.jobId, checkedAt: nowIso };
}
