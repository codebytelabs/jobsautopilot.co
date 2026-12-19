// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getDigestPreview } from '../src/app/api/public/digest-preview/route';
import { GET as getPublicStatus } from '../src/app/api/public/status/route';
import { EmailNotificationsCard } from '../src/components/settings/email-notifications-card';
import {
  clearTransactionalOutbox,
  transactionalOutbox,
} from '../src/lib/email/resend-client';
import * as liveAts from '../src/lib/jobs/live-ats';
import {
  isPgTelemetryEnabled,
  loadPersistedTractionSnapshot,
  persistBetaFeedback,
  persistTelemetryEvent,
} from '../src/lib/telemetry/pg-persistence';

const SAMPLE_LIVE_JOBS = {
  ok: true,
  fetchedAt: '2026-12-19T10:00:00.000Z',
  boards: [
    { company: 'Linear', ok: true, count: 1 },
    { company: 'Supabase', ok: true, count: 1 },
  ],
  totalCatalogBoards: 42,
  freshCount: 18,
  staleFilteredCount: 5,
  maxAgeDays: 45,
  jobs: [
    {
      id: 'job-1',
      title: 'Staff Platform Engineer',
      company: 'Linear',
      location: 'Remote (US / EU)',
      countryCode: 'US',
      workMode: 'remote' as const,
      atsProvider: 'Ashby' as const,
      sourceUrl: 'https://jobs.ashbyhq.com/linear/job-1',
      summary: 'Scale real-time sync infrastructure.',
      skills: ['TypeScript', 'Postgres', 'Distributed Systems'],
      visaFriendly: true,
      postedAgo: '1d ago',
      isFresh: true,
    },
    {
      id: 'job-2',
      title: 'Senior Backend Engineer',
      company: 'Supabase',
      location: 'Worldwide Remote',
      countryCode: 'SG',
      workMode: 'remote' as const,
      atsProvider: 'Ashby' as const,
      sourceUrl: 'https://jobs.ashbyhq.com/supabase/job-2',
      summary: 'Build developer database tooling.',
      skills: ['Postgres', 'Go'],
      visaFriendly: false,
      postedAgo: '2d ago',
      isFresh: true,
    },
  ],
};

describe('V13-01 pg-persistence fail-soft behavior', () => {
  const prevDbUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
  });

  it('fails soft with false/null when DATABASE_URL is absent or in test mode', async () => {
    delete process.env.DATABASE_URL;
    expect(isPgTelemetryEnabled()).toBe(false);

    const record = {
      id: 'evt-1',
      event: 'export_pdf' as const,
      timestamp: '2026-12-19T10:00:00.000Z',
    };
    const feedback = {
      id: 'fb-1',
      rating: 5,
      betterThanOriginal: 'yes' as const,
      timestamp: '2026-12-19T10:00:00.000Z',
    };

    expect(await persistTelemetryEvent(record)).toBe(false);
    expect(await persistBetaFeedback(feedback)).toBe(false);
    expect(await loadPersistedTractionSnapshot()).toBeNull();

    process.env.DATABASE_URL = 'postgres://localhost:5432/test_db';
    expect(isPgTelemetryEnabled()).toBe(false);
    expect(await persistTelemetryEvent(record)).toBe(false);
    expect(await loadPersistedTractionSnapshot()).toBeNull();
  });
});

describe('V13-01 public status and guest digest-preview routes', () => {
  beforeEach(() => {
    clearTransactionalOutbox();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/public/status returns zero-PII shape from cached live jobs', async () => {
    const spy = vi.spyOn(liveAts, 'getLiveJobs').mockResolvedValue(SAMPLE_LIVE_JOBS);
    const res = await getPublicStatus();
    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith({ maxAgeDays: 45 });

    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      ok: true,
      service: 'jobsautopilot',
      liveBoards: 42,
      freshRolesCount: 18,
      staleFilteredCount: 5,
      maxAgeDays: 45,
      themes: 5,
      archetypes: 8,
    });
    expect(typeof body.timestamp).toBe('string');
    expect(Object.keys(body).sort()).toEqual([
      'archetypes',
      'freshRolesCount',
      'liveBoards',
      'maxAgeDays',
      'ok',
      'service',
      'staleFilteredCount',
      'themes',
      'timestamp',
    ]);
  });

  it('GET /api/public/status fails soft with ok: true when live ATS rejects', async () => {
    vi.spyOn(liveAts, 'getLiveJobs').mockRejectedValue(new Error('network down'));
    const res = await getPublicStatus();
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.liveBoards).toBe(0);
    expect(body.freshRolesCount).toBe(0);
  });

  it('GET /api/public/digest-preview builds live preview without auth or sending emails', async () => {
    vi.spyOn(liveAts, 'getLiveJobs').mockResolvedValue(SAMPLE_LIVE_JOBS);
    const res = await getDigestPreview();
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      subject: string;
      html: string;
      text: string;
      jobsCount: number;
      timestamp: string;
    };
    expect(body.ok).toBe(true);
    expect(body.jobsCount).toBe(2);
    expect(body.subject).toContain('2 fresh roles');
    expect(body.html).toContain('Staff Platform Engineer');
    expect(body.html).toContain('Linear');
    expect(body.text).toContain('Supabase');
    expect(typeof body.timestamp).toBe('string');
    expect(transactionalOutbox()).toHaveLength(0);
  });
});

describe('V13-01 EmailNotificationsCard crash fix & live digest preview', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads and renders sandboxed live digest preview on button click', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          subject: 'JobsAutopilot Digest: 2 fresh roles for Candidate Preview',
          html: '<html><body><h1>Fresh Roles</h1><p>Staff Platform Engineer at Linear</p></body></html>',
          text: 'Staff Platform Engineer at Linear',
          jobsCount: 2,
          timestamp: '2026-12-19T10:00:00.000Z',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<EmailNotificationsCard />);
    fireEvent.click(screen.getByRole('button', { name: /Preview Live Digest/i }));

    const iframe = await screen.findByTitle('Live job match digest preview');
    expect(iframe.tagName).toBe('IFRAME');
    expect(iframe.getAttribute('sandbox')).toBe('');
    expect(iframe.getAttribute('srcdoc')).toContain('Staff Platform Engineer at Linear');
    expect(fetchMock).toHaveBeenCalledWith('/api/public/digest-preview', { method: 'GET' });
    expect(screen.getByText(/2 roles/i)).toBeInTheDocument();
  });

  it('handles 401 nested error object without React #31 crash and shows Sign in link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required.',
              request_id: 'req_1',
            },
          }),
          { status: 401, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    render(<EmailNotificationsCard />);
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'candidate@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Test Digest/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Sign in required to send a test email to your inbox.');
    const signInLink = screen.getByRole('link', { name: /Sign in →/i });
    expect(signInLink.getAttribute('href')).toBe('/login');
  });

  it('coerces non-401 nested error objects cleanly to string without crashing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'DELIVERY_BLOCKED',
              message: 'Recipient domain blocked.',
              request_id: 'req_2',
            },
          }),
          { status: 422, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    render(<EmailNotificationsCard />);
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'candidate@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Test Digest/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Recipient domain blocked.');
    });
  });
});
