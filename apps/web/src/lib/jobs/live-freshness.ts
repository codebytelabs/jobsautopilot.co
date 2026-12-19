import { parsePostedDaysAgo } from './live-normalize';
import type { LiveJobDto } from './live-types';

export const DEFAULT_MAX_AGE_DAYS = 45;
export const FRESH_WINDOW_DAYS = 7;

export function normalizeMaxAgeDays(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_MAX_AGE_DAYS;
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_MAX_AGE_DAYS;
  return Math.min(365, Math.max(0, Math.floor(num)));
}

export function resolveJobDaysAgo(job: LiveJobDto, now: number): number | undefined {
  if (typeof job.postedDaysAgo === 'number' && Number.isFinite(job.postedDaysAgo)) {
    return Math.max(0, job.postedDaysAgo);
  }
  return parsePostedDaysAgo(job.postedAgo, now);
}

export function purgeStaleJobs(
  jobs: readonly LiveJobDto[],
  maxAgeDays: number,
  now: number,
): { kept: LiveJobDto[]; staleFilteredCount: number } {
  const kept: LiveJobDto[] = [];
  let staleFilteredCount = 0;
  for (const job of jobs) {
    const days = resolveJobDaysAgo(job, now);
    if (maxAgeDays > 0 && days !== undefined && days > maxAgeDays) {
      staleFilteredCount += 1;
      continue;
    }
    kept.push(
      days !== undefined ? { ...job, postedDaysAgo: days, isFresh: days <= FRESH_WINDOW_DAYS } : job,
    );
  }
  return { kept, staleFilteredCount };
}

function interleaveByCompany(jobs: readonly LiveJobDto[]): LiveJobDto[] {
  const buckets = new Map<string, LiveJobDto[]>();
  for (const job of jobs) {
    const key = job.company.toLowerCase();
    const list = buckets.get(key);
    if (list) list.push(job);
    else buckets.set(key, [job]);
  }
  const queues = [...buckets.values()];
  const out: LiveJobDto[] = [];
  let index = 0;
  while (out.length < jobs.length) {
    let pushed = false;
    for (const queue of queues) {
      const item = queue[index];
      if (item) {
        out.push(item);
        pushed = true;
      }
    }
    if (!pushed) break;
    index += 1;
  }
  return out;
}

export function sortAndDiversifyJobs(jobs: readonly LiveJobDto[], perCompanyCap: number): LiveJobDto[] {
  const sorted = [...jobs].sort((a, b) => {
    const aDays = a.postedDaysAgo ?? Number.MAX_SAFE_INTEGER;
    const bDays = b.postedDaysAgo ?? Number.MAX_SAFE_INTEGER;
    return aDays - bDays;
  });
  const fresh = interleaveByCompany(sorted.filter((job) => job.isFresh === true));
  const regular = interleaveByCompany(sorted.filter((job) => job.isFresh !== true));
  const companyCounts = new Map<string, number>();
  const result: LiveJobDto[] = [];
  for (const job of [...fresh, ...regular]) {
    const key = job.company.toLowerCase();
    const count = companyCounts.get(key) ?? 0;
    if (count >= perCompanyCap) continue;
    companyCounts.set(key, count + 1);
    result.push(job);
  }
  return result;
}

export function computeVerticalCounts(jobs: readonly LiveJobDto[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const job of jobs) {
    const key = job.industryVertical ?? 'software_ai';
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
