// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import sitemap from '../src/app/sitemap';
import { MarketingFooter } from '../src/components/marketing/marketing-footer';
import type { LiveJobsResponse } from '../src/lib/jobs/live-types';

const mockGetLiveJobs = vi.fn<() => Promise<LiveJobsResponse>>();

vi.mock('../src/lib/jobs/live-ats', () => ({
  getLiveJobs: () => mockGetLiveJobs(),
}));

import InvestorsPage, { metadata, revalidate } from '../src/app/(marketing)/investors/page';

const SAMPLE_LIVE_RESPONSE: LiveJobsResponse = {
  ok: true,
  fetchedAt: '2026-12-19T10:30:00.000Z',
  boards: [
    { company: 'Stripe', ok: true, count: 14 },
    { company: 'Linear', ok: true, count: 8 },
    { company: 'DownCo', ok: false, count: 0 },
  ],
  jobs: [
    {
      id: 'job-1',
      title: 'Staff Engineer',
      company: 'Stripe',
      location: 'Remote',
      countryCode: 'US',
      workMode: 'remote',
      atsProvider: 'Greenhouse',
      sourceUrl: 'https://boards.greenhouse.io/stripe/jobs/1',
      summary: 'Build systems',
      skills: ['TypeScript'],
      visaFriendly: true,
      postedAgo: '2d ago',
      isFresh: true,
    },
  ],
  totalCatalogBoards: 112,
  freshCount: 42,
  staleFilteredCount: 19,
  maxAgeDays: 45,
};

function renderAsyncPage(element: Awaited<ReturnType<typeof InvestorsPage>>) {
  return render(element);
}

describe('V13 /investors page & discovery wiring', () => {
  beforeEach(() => {
    mockGetLiveJobs.mockReset();
  });

  it('exports canonical /investors metadata, 300s ISR revalidate, and sitemap/footer/llms entries', () => {
    expect(revalidate).toBe(300);
    expect(metadata.alternates?.canonical).toBe('/investors');
    expect(String(metadata.title ?? '').length).toBeGreaterThan(0);
    expect(metadata.openGraph?.images).toBeDefined();

    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toContain('/investors');

    const llmsPath = path.resolve(__dirname, '../public/llms.txt');
    expect(fs.readFileSync(llmsPath, 'utf8')).toContain('/investors');

    const { container } = render(<MarketingFooter />);
    expect(container.querySelector('a[href="/investors"]')).not.toBeNull();
  });

  it('renders live ATS metrics, comps table, CTAs, milestones, and BreadcrumbList JSON-LD', async () => {
    mockGetLiveJobs.mockResolvedValueOnce(SAMPLE_LIVE_RESPONSE);
    const { container } = renderAsyncPage(await InvestorsPage());
    const text = container.textContent ?? '';

    expect(container.querySelector('h1')?.textContent).toContain(
      'Borderless, Fact-Locked Career Infrastructure',
    );
    expect(text).toContain('42');
    expect(text).toContain('2');
    expect(text).toContain('19');
    expect(text).toContain('112 cataloged boards');
    expect(text).toContain('~95%');

    for (const comp of ['AIApply', 'Simplify', 'Jobright', 'Teal']) {
      expect(text).toContain(comp);
    }
    expect(text).toContain('$546K');
    expect(text).toContain('$4.2M');
    expect(text).toContain('$7.7M');
    expect(text).toContain('$7.5M');

    expect(text).toContain('200–500 WAU');
    expect(text).toContain('20–50 Paid Passes');
    expect(text).toContain('5–10 Callbacks');

    expect(container.querySelector('a[href="/studio"]')).not.toBeNull();
    expect(container.querySelector('a[href="/pricing"]')).not.toBeNull();

    const script = container.querySelector('script[type="application/ld+json"]');
    const jsonLd = JSON.parse(script?.textContent ?? '{}') as { '@type'?: string };
    expect(jsonLd['@type']).toBe('BreadcrumbList');
  });

  it('degrades gracefully when getLiveJobs rejects without crashing or fabricating counts', async () => {
    mockGetLiveJobs.mockRejectedValueOnce(new Error('network timeout'));
    const { container } = renderAsyncPage(await InvestorsPage());
    const text = container.textContent ?? '';

    expect(container.querySelector('h1')).not.toBeNull();
    expect(text).toContain('Unavailable');
    expect(text).toContain('no fallback counts fabricated');
    expect(text).toContain('AIApply');
    expect(container.querySelector('a[href="/studio"]')).not.toBeNull();
  });
});
