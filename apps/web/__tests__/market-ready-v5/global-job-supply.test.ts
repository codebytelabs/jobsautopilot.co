import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../src/app/api/public/jobs/live/route';
import { fetchPublicAggregators } from '../../src/lib/jobs/live-aggregators';
import { clearLiveJobsCache, getLiveJobs } from '../../src/lib/jobs/live-ats';
import {
  LIVE_BOARDS,
  parseCustomBoardsParam,
  selectBoardsForQuery,
} from '../../src/lib/jobs/live-boards-catalog';
import { INDUSTRY_VERTICALS, isLiveJobDto } from '../../src/lib/jobs/live-types';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockSupplyFetch(url: string): Response {
  if (url.includes('boards-api.greenhouse.io/v1/boards/custompay')) {
    return jsonResponse({
      jobs: [{
        id: 101, title: 'Staff Payments Engineer', location: { name: 'London, UK' },
        absolute_url: 'https://boards.greenhouse.io/custompay/jobs/101',
        content: '<p>Build global payments rails in Go and TypeScript.</p>', updated_at: new Date().toISOString(),
      }],
    });
  }
  if (url.includes('boards-api.greenhouse.io/v1/boards/stripe')) {
    return jsonResponse({
      jobs: [{
        id: 202, title: 'Risk & Treasury Analyst', location: { name: 'San Francisco, US' },
        absolute_url: 'https://stripe.com/jobs/202',
        content: '<p>Manage global payments settlement and financial risk.</p>', updated_at: new Date().toISOString(),
      }],
    });
  }
  if (url.includes('remotive.com/api/remote-jobs')) {
    return jsonResponse({
      jobs: [{
        id: 303, url: 'https://remotive.com/remote-jobs/finance/303', title: 'Fintech Payments Architect',
        company_name: 'PayFlow', category: 'Finance', candidate_required_location: 'Worldwide',
        publication_date: new Date().toISOString(), description: '<p>Remote fintech payments systems.</p>',
      }],
    });
  }
  if (url.includes('arbeitnow.com/api/job-board-api')) {
    return jsonResponse({
      data: [{
        slug: '404', title: 'Fintech Compliance Lead', company_name: 'EuroBank', location: 'Berlin, Germany',
        remote: true, url: 'https://www.arbeitnow.com/view/404', description: '<p>Payments and banking.</p>',
        tags: ['fintech', 'finance'], created_at: Math.floor(Date.now() / 1000),
      }],
    });
  }
  if (url.includes('jobicy.com/api/v2/remote-jobs')) {
    return jsonResponse({
      jobs: [{
        id: 505, url: 'https://jobicy.com/jobs/505', jobTitle: 'Crypto Treasury Engineer',
        companyName: 'VaultCo', jobIndustry: ['Finance'], jobGeo: 'Remote',
        pubDate: new Date().toISOString(), jobDescription: '<p>Build fintech custody tooling.</p>',
      }],
    });
  }
  return jsonResponse({ jobs: [] }, 404);
}

describe('global multi-industry job supply (MR-03)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearLiveJobsCache();
  });

  it('provides >= 100 boards covering all 8 non-all industry verticals', () => {
    expect(LIVE_BOARDS.length).toBeGreaterThanOrEqual(100);
    const covered = new Set(LIVE_BOARDS.map((b) => b.vertical));
    for (const vertical of INDUSTRY_VERTICALS) {
      expect(covered.has(vertical)).toBe(true);
    }
    expect(LIVE_BOARDS.every((b) => b.slug.length > 0 && b.company.length > 0)).toBe(true);
  });

  it('parses custom boards safely and selects vertical + custom batches', () => {
    const parsed = parseCustomBoardsParam(
      'greenhouse:stripe:Stripe,lever:netflix:Netflix,invalid:bad:Bad,ashby:bad slug:Skip',
    );
    expect(parsed).toEqual([
      { company: 'Stripe', provider: 'Greenhouse', slug: 'stripe', vertical: 'global_remote' },
      { company: 'Netflix', provider: 'Lever', slug: 'netflix', vertical: 'global_remote' },
    ]);

    const batch = selectBoardsForQuery('finance_fintech', parsed, 18);
    expect(batch).toHaveLength(15);
    expect(batch[0]?.slug).toBe('stripe');
    expect(batch[1]?.slug).toBe('netflix');
    expect(batch.slice(2).every((b) => b.vertical === 'finance_fintech')).toBe(true);

    const allBatch = selectBoardsForQuery('all', [], 18);
    expect(allBatch).toHaveLength(18);
    expect(new Set(allBatch.map((b) => b.vertical)).size).toBe(INDUSTRY_VERTICALS.length);
  });

  it('fetches vertical boards, custom boards, and public aggregators cleanly', async () => {
    vi.stubGlobal('fetch', vi.fn((input: string | URL) => Promise.resolve(mockSupplyFetch(String(input)))));
    const custom = parseCustomBoardsParam('greenhouse:custompay:CustomPay:finance_fintech');
    const res = await getLiveJobs({ force: true, vertical: 'finance_fintech', customBoards: custom });

    expect(res.ok).toBe(true);
    expect(res.totalCatalogBoards).toBe(LIVE_BOARDS.length);
    expect(res.jobs.length).toBeGreaterThanOrEqual(5);
    expect(res.jobs.every((job) => isLiveJobDto(job))).toBe(true);
    expect(res.jobs.some((job) => job.company === 'CustomPay' && job.industryVertical === 'finance_fintech')).toBe(true);
    expect(res.jobs.some((job) => job.company === 'Stripe' && job.title === 'Risk & Treasury Analyst')).toBe(true);
    expect(res.jobs.some((job) => job.atsProvider === 'Direct' && job.company === 'PayFlow')).toBe(true);
  });

  it('handles offline, timeout, and 429 failures gracefully without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('Network timeout'))));
    await expect(fetchPublicAggregators('engineer', 'software_ai')).resolves.toEqual([]);
    const offline = await getLiveJobs({ force: true, vertical: 'software_ai' });
    expect(offline.ok).toBe(false);
    expect(offline.jobs).toEqual([]);
  });

  it('supports ?vertical=, ?q=, and ?custom= on GET /api/public/jobs/live', async () => {
    vi.stubGlobal('fetch', vi.fn((input: string | URL) => Promise.resolve(mockSupplyFetch(String(input)))));
    const req = new Request(
      'https://jobsautopilot.co/api/public/jobs/live?vertical=finance_fintech&q=payments&custom=greenhouse:custompay:CustomPay:finance_fintech',
    );
    const response = await GET(req);
    expect(response.status).toBe(200);
    const json = (await response.json()) as { ok: boolean; jobs: Array<{ title: string; company: string }> };
    expect(json.ok).toBe(true);
    expect(json.jobs.length).toBeGreaterThanOrEqual(3);
    expect(json.jobs.every((j) => `${j.title} ${j.company}`.toLowerCase().includes('payments') || j.company === 'PayFlow' || j.company === 'EuroBank' || j.company === 'Stripe' || j.company === 'CustomPay')).toBe(true);
  });
});
