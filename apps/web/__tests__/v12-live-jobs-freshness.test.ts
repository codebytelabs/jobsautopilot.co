import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../src/app/api/public/jobs/live/route';
import { clearLiveJobsCache, getLiveJobs } from '../src/lib/jobs/live-ats';
import { normalizeMaxAgeDays, purgeStaleJobs, sortAndDiversifyJobs } from '../src/lib/jobs/live-freshness';
import { buildDto, inferCountry, isRelevantRole, parsePostedDaysAgo } from '../src/lib/jobs/live-normalize';
import type { LiveJobDto } from '../src/lib/jobs/live-types';

const DAY_MS = 86_400_000;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function isoDaysAgo(now: number, days: number): string {
  return new Date(now - days * DAY_MS).toISOString();
}

function makeFreshnessMockFetch(now: number): ReturnType<typeof vi.fn> {
  return vi.fn((input: string | URL) => {
    const url = String(input);
    if (url.includes('api.ashbyhq.com/posting-api/job-board/openai')) {
      return Promise.resolve(
        jsonResponse({
          jobs: [
            {
              id: 'oai-ghost-1',
              title: 'Research Engineer, Legacy Systems',
              location: 'San Francisco, US',
              jobUrl: 'https://jobs.ashbyhq.com/openai/oai-ghost-1',
              descriptionPlain: 'Python distributed systems.',
              publishedAt: isoDaysAgo(now, 480),
            },
            {
              id: 'oai-stale-60',
              title: 'Staff Infrastructure Engineer',
              location: 'San Francisco, US',
              jobUrl: 'https://jobs.ashbyhq.com/openai/oai-stale-60',
              descriptionPlain: 'Kubernetes and Go.',
              publishedAt: isoDaysAgo(now, 60),
            },
            {
              id: 'oai-fresh-2',
              title: 'Senior Database Reliability Engineer (DBA)',
              location: 'San Francisco, US',
              jobUrl: 'https://jobs.ashbyhq.com/openai/oai-fresh-2',
              descriptionPlain: 'PostgreSQL, SQL, and Kubernetes clusters.',
              publishedAt: isoDaysAgo(now, 2),
            },
          ],
        }),
      );
    }
    if (url.includes('boards-api.greenhouse.io/v1/boards/anthropic')) {
      return Promise.resolve(
        jsonResponse({
          jobs: Array.from({ length: 8 }, (_, idx) => ({
            id: `ant-${idx + 1}`,
            title: `Cloud Platform Engineer ${idx + 1}`,
            location: { name: 'London, UK' },
            absolute_url: `https://boards.greenhouse.io/anthropic/jobs/ant-${idx + 1}`,
            content: '<p>Rust, Python, and AWS cloud infrastructure.</p>',
            updated_at: isoDaysAgo(now, 1),
          })),
        }),
      );
    }
    if (url.includes('boards-api.greenhouse.io/v1/boards/stripe')) {
      return Promise.resolve(
        jsonResponse({
          jobs: [
            {
              id: 'str-mid-20',
              title: 'Senior Finance Operations Lead',
              location: { name: 'Singapore' },
              absolute_url: 'https://boards.greenhouse.io/stripe/jobs/str-mid-20',
              content: '<p>Treasury and global financial operations across APAC.</p>',
              updated_at: isoDaysAgo(now, 20),
            },
            {
              id: 'str-fresh-3',
              title: 'Principal Product Manager, Billing',
              location: { name: 'Vienna, Austria' },
              absolute_url: 'https://boards.greenhouse.io/stripe/jobs/str-fresh-3',
              content: '<p>Lead payments product across DACH and EU.</p>',
              updated_at: isoDaysAgo(now, 3),
            },
          ],
        }),
      );
    }
    if (url.includes('arbeitnow.com/api/job-board-api')) {
      return Promise.resolve(
        jsonResponse({
          data: [
            {
              slug: 'eu-dba-1',
              title: 'Senior PostgreSQL DBA & Cloud Engineer',
              company_name: 'EuroCloud',
              location: 'Berlin, Germany',
              remote: true,
              url: 'https://www.arbeitnow.com/view/eu-dba-1',
              description: '<p>PostgreSQL, Terraform, and AWS in DACH.</p>',
              tags: ['devops', 'database'],
              created_at: Math.floor((now - 4 * DAY_MS) / 1000),
            },
          ],
        }),
      );
    }
    return Promise.resolve(jsonResponse({ jobs: [] }, 404));
  });
}

describe('V12-02 live jobs freshness, purge, and diversity', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearLiveJobsCache();
  });

  it('parses ISO dates, unix timestamps, and relative postedAgo strings cleanly', () => {
    const now = Date.UTC(2026, 11, 19, 12, 0, 0);
    expect(parsePostedDaysAgo('16mo ago', now)).toBe(480);
    expect(parsePostedDaysAgo('3d ago', now)).toBe(3);
    expect(parsePostedDaysAgo('5h ago', now)).toBe(0);
    expect(parsePostedDaysAgo('Today', now)).toBe(0);
    expect(parsePostedDaysAgo('2w ago', now)).toBe(14);
    expect(parsePostedDaysAgo(isoDaysAgo(now, 6), now)).toBe(6);
    expect(parsePostedDaysAgo(Math.floor((now - 10 * DAY_MS) / 1000), now)).toBe(10);
    expect(parsePostedDaysAgo('Recently', now)).toBeUndefined();
  });

  it('recognizes DBA, Cloud, Infrastructure, and EU/DACH/APAC locations', () => {
    expect(isRelevantRole('Senior Database Reliability Engineer (DBA)')).toBe(true);
    expect(isRelevantRole('Cloud Infrastructure Architect')).toBe(true);
    expect(inferCountry('Vienna, Austria')).toBe('AT');
    expect(inferCountry('Berlin, Germany')).toBe('DE');
    expect(inferCountry('Singapore')).toBe('SG');
    expect(inferCountry('Europe (EMEA)')).toBe('EU');

    const dto = buildDto({
      provider: 'Ashby',
      company: 'OpenAI',
      externalId: '1',
      title: 'Cloud Infrastructure DBA',
      location: 'Berlin, Germany',
      url: 'https://jobs.ashbyhq.com/openai/1',
      text: 'PostgreSQL, SQL, and AWS',
      postedAt: '3d ago',
      workplaceHint: 'remote',
      now: Date.now(),
    });
    expect(dto?.postedDaysAgo).toBe(3);
    expect(dto?.isFresh).toBe(true);
  });

  it('purges stale 16mo ago and 60d jobs by default (maxAgeDays=45) and retains them when maxAgeDays=0', async () => {
    const now = Date.now();
    const fetchSpy = makeFreshnessMockFetch(now);
    vi.stubGlobal('fetch', fetchSpy);

    const res45 = await getLiveJobs({ force: true, vertical: 'all' });
    expect(res45.maxAgeDays).toBe(45);
    expect(res45.staleFilteredCount).toBe(2);
    expect(res45.jobs.some((j) => j.id.includes('oai-ghost-1'))).toBe(false);
    expect(res45.jobs.some((j) => j.id.includes('oai-stale-60'))).toBe(false);
    expect(res45.jobs.some((j) => j.id.includes('oai-fresh-2'))).toBe(true);

    const expectedFresh = res45.jobs.filter((j) => (j.postedDaysAgo ?? 99) <= 7).length;
    expect(res45.freshCount).toBe(expectedFresh);
    expect(res45.jobs.every((j) => j.isFresh === ((j.postedDaysAgo ?? 99) <= 7))).toBe(true);
    expect(res45.verticalCounts?.software_ai).toBeGreaterThanOrEqual(9);
    expect(res45.verticalCounts?.finance_fintech).toBe(2);

    // Every outbound fetch uses an AbortSignal timeout
    for (const call of fetchSpy.mock.calls) {
      const init = call[1] as RequestInit | undefined;
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }

    const resAll = await getLiveJobs({ force: true, vertical: 'all', maxAgeDays: 0 });
    expect(resAll.maxAgeDays).toBe(0);
    expect(resAll.staleFilteredCount).toBe(0);
    expect(resAll.jobs.some((j) => j.id.includes('oai-ghost-1'))).toBe(true);
    expect(resAll.jobs.some((j) => j.id.includes('oai-stale-60'))).toBe(true);
  });

  it('prioritizes fresh (<=7d) jobs first while preserving company diversity across top slots', () => {
    const base: Omit<LiveJobDto, 'id' | 'company' | 'postedAgo' | 'postedDaysAgo' | 'isFresh'> = {
      title: 'Staff Engineer',
      location: 'Remote',
      countryCode: 'Remote',
      workMode: 'remote',
      atsProvider: 'Greenhouse',
      sourceUrl: 'https://example.com/job',
      summary: 'Systems work',
      skills: ['Go'],
      visaFriendly: false,
    };
    const manyFromA = Array.from({ length: 10 }, (_, i) => ({
      ...base,
      id: `a-${i}`,
      company: 'MegaCorp',
      postedAgo: 'Today',
      postedDaysAgo: 0,
      isFresh: true,
    }));
    const otherCompanies: LiveJobDto[] = [
      { ...base, id: 'b-1', company: 'BetaCo', postedAgo: '2d ago', postedDaysAgo: 2, isFresh: true },
      { ...base, id: 'c-1', company: 'GammaCo', postedAgo: '4d ago', postedDaysAgo: 4, isFresh: true },
      { ...base, id: 'd-old', company: 'DeltaCo', postedAgo: '25d ago', postedDaysAgo: 25, isFresh: false },
    ];
    const sorted = sortAndDiversifyJobs([...manyFromA, ...otherCompanies], 20);
    expect(sorted.slice(0, 3).map((j) => j.company)).toEqual(['MegaCorp', 'BetaCo', 'GammaCo']);
    expect(sorted[sorted.length - 1]?.company).toBe('DeltaCo');
  });

  it('purges legacy DTOs that only carry relative postedAgo strings like 16mo ago', () => {
    const now = Date.now();
    const { kept, staleFilteredCount } = purgeStaleJobs(
      [
        {
          id: 'ghost-rel',
          title: 'Legacy Role',
          company: 'OpenAI',
          location: 'SF',
          countryCode: 'US',
          workMode: 'onsite',
          atsProvider: 'Ashby',
          sourceUrl: 'https://jobs.ashbyhq.com/openai/ghost-rel',
          summary: 'Old',
          skills: [],
          visaFriendly: false,
          postedAgo: '16mo ago',
        },
        {
          id: 'fresh-rel',
          title: 'Active Role',
          company: 'OpenAI',
          location: 'SF',
          countryCode: 'US',
          workMode: 'onsite',
          atsProvider: 'Ashby',
          sourceUrl: 'https://jobs.ashbyhq.com/openai/fresh-rel',
          summary: 'New',
          skills: [],
          visaFriendly: false,
          postedAgo: '5h ago',
        },
      ],
      45,
      now,
    );
    expect(staleFilteredCount).toBe(1);
    expect(kept).toHaveLength(1);
    expect(kept[0]?.id).toBe('fresh-rel');
    expect(kept[0]?.isFresh).toBe(true);
    expect(kept[0]?.postedDaysAgo).toBe(0);
  });

  it('supports ?maxAgeDays= query param on GET /api/public/jobs/live with 0..365 clamping', async () => {
    expect(normalizeMaxAgeDays(null)).toBe(45);
    expect(normalizeMaxAgeDays('-10')).toBe(0);
    expect(normalizeMaxAgeDays('999')).toBe(365);
    expect(normalizeMaxAgeDays('not-a-number')).toBe(45);

    const now = Date.now();
    vi.stubGlobal('fetch', makeFreshnessMockFetch(now));

    const defaultRes = await GET(new Request('https://jobsautopilot.co/api/public/jobs/live?refresh=1'));
    expect(defaultRes.status).toBe(200);
    const defaultJson = (await defaultRes.json()) as {
      ok: boolean;
      maxAgeDays: number;
      freshCount: number;
      staleFilteredCount: number;
      verticalCounts: Record<string, number>;
      jobs: LiveJobDto[];
    };
    expect(defaultJson.ok).toBe(true);
    expect(defaultJson.maxAgeDays).toBe(45);
    expect(defaultJson.staleFilteredCount).toBe(2);
    expect(defaultJson.freshCount).toBeGreaterThanOrEqual(10);
    expect(defaultJson.verticalCounts.software_ai).toBeGreaterThanOrEqual(9);
    // Diverse top 3: Anthropic, OpenAI, Stripe/EuroCloud all appear before Anthropic floods slots
    const top4Companies = new Set(defaultJson.jobs.slice(0, 4).map((j) => j.company));
    expect(top4Companies.size).toBeGreaterThanOrEqual(3);

    const zeroRes = await GET(new Request('https://jobsautopilot.co/api/public/jobs/live?maxAgeDays=0'));
    const zeroJson = (await zeroRes.json()) as { maxAgeDays: number; staleFilteredCount: number; jobs: LiveJobDto[] };
    expect(zeroJson.maxAgeDays).toBe(0);
    expect(zeroJson.staleFilteredCount).toBe(0);
    expect(zeroJson.jobs.some((j) => j.id.includes('oai-ghost-1'))).toBe(true);
  });
});
