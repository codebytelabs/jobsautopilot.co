// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as exportPdfPost } from '../src/app/api/public/export-pdf/route';
import { INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import type { LiveJobsResponse } from '../src/lib/jobs/live-types';

const mockGetLiveJobs = vi.fn<() => Promise<LiveJobsResponse>>();

vi.mock('../src/lib/jobs/live-ats', () => ({
  getLiveJobs: () => mockGetLiveJobs(),
}));

import InvestorsPage from '../src/app/(marketing)/investors/page';

const SAMPLE_LIVE_RESPONSE: LiveJobsResponse = {
  ok: true,
  fetchedAt: '2026-12-19T12:00:00.000Z',
  boards: [{ company: 'Stripe', ok: true, count: 10 }],
  jobs: [],
  totalCatalogBoards: 112,
  freshCount: 10,
  staleFilteredCount: 4,
  maxAgeDays: 45,
};

function renderAsyncPage(element: Awaited<ReturnType<typeof InvestorsPage>>) {
  return render(element);
}

describe('V14-04 PDF ATS verification headers & investor moat surface', () => {
  beforeEach(() => {
    mockGetLiveJobs.mockReset();
  });

  it('emits X-ATS-Verified, X-ATS-Parse-Score, and X-ATS-Page-Count on PDF export', async () => {
    const req = new Request('http://localhost/api/public/export-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        application: INITIAL_AUTOPILOT_STATE.applications[0],
        baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
        archetype: 'americas_letter',
        theme: 'classic_engineering',
        answerVault: INITIAL_AUTOPILOT_STATE.answerVault,
      }),
    });

    const res = await exportPdfPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('X-ATS-Verified')).toBe('pass');
    expect(Number(res.headers.get('X-ATS-Parse-Score'))).toBeGreaterThanOrEqual(90);
    expect(Number(res.headers.get('X-ATS-Page-Count'))).toBeGreaterThanOrEqual(1);
    expect(res.headers.get('X-ATS-Page-Count')).toBe(res.headers.get('X-CV-Page-Count'));
  });

  it('renders all 4 V14 deterministic engine moats on /investors', async () => {
    mockGetLiveJobs.mockResolvedValueOnce(SAMPLE_LIVE_RESPONSE);
    const { container } = renderAsyncPage(await InvestorsPage());
    const text = container.textContent ?? '';

    expect(text).toContain('Deterministic Engine Moats (V14)');
    expect(text).toContain('Posting Prompt-Injection Guard');
    expect(text).toContain('Verbatim Work-Auth Eligibility Gate');
    expect(text).toContain('Echo-Trap & AI-Cliché Detector');
    expect(text).toContain('Post-Export PDF ATS Verifier');
    expect(text).toContain('X-ATS-Verified');
    expect(text).toContain('X-ATS-Parse-Score');
    expect(text).toContain('X-ATS-Page-Count');
  });
});
