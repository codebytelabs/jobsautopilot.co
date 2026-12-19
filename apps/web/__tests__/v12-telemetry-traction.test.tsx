// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminHealthPage from '../src/app/(admin)/health/page';
import { POST as postBetaFeedback } from '../src/app/api/public/beta-feedback/route';
import { POST as postTelemetry } from '../src/app/api/public/telemetry/route';
import { GET as getAdminTraction } from '../src/app/api/v1/admin/traction/route';
import { TractionDashboard } from '../src/components/admin/traction-dashboard';
import { BetaFeedbackWidget } from '../src/components/shell/beta-feedback-widget';
import {
  getSystemReadiness,
  getTractionSnapshot,
  recordBetaFeedback,
  recordTelemetryEvent,
  resetTelemetryStoreForTests,
} from '../src/lib/telemetry/funnel-store';
import type { TractionApiResponse } from '../src/lib/telemetry/types';

describe('V12-03 funnel-store & zero-PII readiness', () => {
  const prevEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    CRON_SECRET: process.env.CRON_SECRET,
    RENDERCV_SANDBOX_URL: process.env.RENDERCV_SANDBOX_URL,
  };

  beforeEach(() => {
    resetTelemetryStoreForTests();
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(prevEnv)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
    vi.unstubAllGlobals();
  });

  it('computes KPIs accurately, caps ring buffers, and strips PII', () => {
    recordTelemetryEvent('cv_uploaded');
    recordTelemetryEvent('cv_uploaded');
    recordTelemetryEvent('cv_parsed_ok', { email: 'leak@example.com', tier: 'tier1', contact: 'alice@example.com' });
    recordTelemetryEvent('export_pdf');
    recordTelemetryEvent('export_docx');
    recordTelemetryEvent('guided_apply_opened');
    recordTelemetryEvent('guided_apply_opened');
    recordTelemetryEvent('application_submitted');
    recordTelemetryEvent('paywall_hit');

    recordBetaFeedback({
      rating: 5,
      betterThanOriginal: 'yes',
      roleCategory: 'Staff Backend',
      market: 'US',
      note: 'Much cleaner than Word CV; reach out at bob@example.com',
    });
    recordBetaFeedback({ rating: 3, betterThanOriginal: 'close', roleCategory: 'PM', market: 'EU' });

    const snap = getTractionSnapshot();
    expect(snap.counts.cv_uploaded).toBe(2);
    expect(snap.counts.cv_parsed_ok).toBe(1);
    expect(snap.totalExports).toBe(2);
    expect(snap.cvUploadToExportPct).toBe(100);
    expect(snap.guidedApplyConversionPct).toBe(50);
    expect(snap.counts.paywall_hit).toBe(1);
    expect(snap.counts.beta_feedback_submitted).toBe(2);
    expect(snap.feedbackCount).toBe(2);
    expect(snap.pmfBetterThanOriginalPct).toBe(50);
    expect(snap.avgBetaRating).toBe(4);
    expect(snap.recentFeedback).toHaveLength(2);
    expect(snap.recentFeedback[1]?.note).toContain('[redacted]');
    expect(snap.recentFeedback[1]?.note).not.toContain('bob@example.com');

    for (let i = 0; i < 520; i += 1) recordTelemetryEvent('cv_uploaded');
    const capped = getTractionSnapshot();
    expect(capped.bufferedEventCount).toBe(500);
    expect(capped.counts.cv_uploaded).toBe(522);
  });

  it('returns boolean-only readiness flags and never leaks secret values', async () => {
    process.env.DATABASE_URL = 'postgres://super-secret-db-password@db.local/app';
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-secret-openrouter-value';
    process.env.RESEND_API_KEY = 're_secret_resend_key_123';
    process.env.STRIPE_SECRET_KEY = 'sk_live_secret_stripe_key_123';
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    process.env.CRON_SECRET = 'cron-secret-value-xyz';
    delete process.env.RENDERCV_SANDBOX_URL;

    expect(getSystemReadiness()).toEqual({
      database: true,
      openrouter: true,
      resend: true,
      stripe: true,
      razorpay: false,
      cronSecret: true,
      rendercvSandbox: false,
      betterAuth: true,
    });

    const res = await getAdminTraction(new Request('http://localhost/api/v1/admin/traction'));
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).not.toContain('super-secret-db-password');
    expect(bodyText).not.toContain('sk-or-v1-secret-openrouter-value');
    expect(bodyText).not.toContain('re_secret_resend_key_123');
    expect(bodyText).not.toContain('sk_live_secret_stripe_key_123');
    expect(bodyText).not.toContain('cron-secret-value-xyz');

    const json = JSON.parse(bodyText) as TractionApiResponse;
    expect(json.ok).toBe(true);
    expect(json.readiness.razorpay).toBe(false);
    expect(json.readiness.stripe).toBe(true);
  });
});

describe('V12-03 Public telemetry & beta-feedback API routes', () => {
  beforeEach(() => resetTelemetryStoreForTests());

  it('validates and records POST /api/public/telemetry', async () => {
    const okRes = await postTelemetry(
      new Request('http://localhost/api/public/telemetry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ event: 'export_pdf', meta: { theme: 'classic' } }),
      }),
    );
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({ ok: true, event: 'export_pdf' });
    expect(getTractionSnapshot().counts.export_pdf).toBe(1);

    const badRes = await postTelemetry(
      new Request('http://localhost/api/public/telemetry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ event: 'not_a_real_event' }),
      }),
    );
    expect(badRes.status).toBe(400);
  });

  it('validates and stores POST /api/public/beta-feedback', async () => {
    const okRes = await postBetaFeedback(
      new Request('http://localhost/api/public/beta-feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rating: 5,
          betterThanOriginal: 'yes',
          roleCategory: 'Data Engineer',
          market: 'Germany',
          note: 'Europe A4 layout was clean and accurate.',
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { ok: boolean; id: string };
    expect(okJson.ok).toBe(true);
    expect(typeof okJson.id).toBe('string');

    const snap = getTractionSnapshot();
    expect(snap.counts.beta_feedback_submitted).toBe(1);
    expect(snap.pmfBetterThanOriginalPct).toBe(100);
    expect(snap.avgBetaRating).toBe(5);

    const badRes = await postBetaFeedback(
      new Request('http://localhost/api/public/beta-feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rating: 9, betterThanOriginal: 'maybe' }),
      }),
    );
    expect(badRes.status).toBe(400);
  });
});

describe('V12-03 BetaFeedbackWidget & TractionDashboard UI', () => {
  beforeEach(() => resetTelemetryStoreForTests());
  afterEach(() => vi.unstubAllGlobals());

  it('opens BetaFeedbackWidget dialog, submits PMF feedback, and shows thank-you state', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, id: 'fb-1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<BetaFeedbackWidget />);
    const trigger = screen.getByRole('button', { name: /Beta Feedback/i });
    expect(trigger.className).toContain('z-30');
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Rate 5 stars' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    fireEvent.change(screen.getByPlaceholderText(/Backend, PM, Finance/i), { target: { value: 'Platform Engineer' } });
    fireEvent.change(screen.getByPlaceholderText(/US, EU, UK, India/i), { target: { value: 'UK' } });
    fireEvent.change(screen.getByPlaceholderText(/What stood out or felt off/i), { target: { value: 'Instant A4 export was sharp.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Feedback' }));

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Thank you for the beta signal'));
    expect(fetchMock).toHaveBeenCalledWith('/api/public/beta-feedback', expect.objectContaining({ method: 'POST' }));
    const sent = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.body));
    expect(sent).toEqual({
      rating: 5,
      betterThanOriginal: 'yes',
      roleCategory: 'Platform Engineer',
      market: 'UK',
      note: 'Instant A4 export was sharp.',
    });
  });

  it('renders TractionDashboard from /api/v1/admin/traction and copies investor JSON snapshot', async () => {
    const sampleResponse: TractionApiResponse = {
      ok: true,
      generatedAt: '2026-12-19T12:00:00.000Z',
      readiness: { database: true, openrouter: true, resend: false, stripe: true, razorpay: false, cronSecret: false, rendercvSandbox: true, betterAuth: true },
      metrics: {
        counts: { cv_uploaded: 10, cv_parsed_ok: 9, export_pdf: 5, export_docx: 2, export_cover_letter: 1, guided_apply_opened: 4, application_submitted: 3, paywall_hit: 2, signup_completed: 4, beta_feedback_submitted: 2 },
        totalExports: 8,
        cvUploadToExportPct: 80,
        guidedApplyConversionPct: 75,
        pmfBetterThanOriginalPct: 100,
        avgBetaRating: 4.5,
        feedbackCount: 2,
        recentFeedback: [{ id: 'f1', rating: 5, betterThanOriginal: 'yes', roleCategory: 'Backend', market: 'EU', note: 'Best CV parser I have tried.', timestamp: '2026-12-19T11:55:00.000Z' }],
        bufferedEventCount: 42,
      },
    };
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(sampleResponse), { status: 200 })));
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<TractionDashboard />);
    await waitFor(() => expect(screen.getByText('Production Readiness Matrix')).toBeInTheDocument());

    expect(screen.getByText('Postgres DB')).toBeInTheDocument();
    expect(screen.getByText('Resend Email')).toBeInTheDocument();
    expect(screen.getAllByText('Configured').length).toBe(5);
    expect(screen.getAllByText('Needs Env Key').length).toBe(3);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('4.5 / 5')).toBeInTheDocument();
    expect(screen.getByText(/Best CV parser I have tried/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Copy Investor Snapshot JSON/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain('"pmfBetterThanOriginalPct": 100');
    expect(screen.getByRole('button', { name: /Copied Snapshot JSON/i })).toBeInTheDocument();
  });

  it('renders AdminHealthPage server snapshot cleanly', () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 401 })));
    render(<AdminHealthPage />);
    expect(screen.getByRole('heading', { name: /Readiness & Live Traction/i })).toBeInTheDocument();
    expect(screen.getByText('Production Readiness Matrix')).toBeInTheDocument();
    expect(screen.getByText('Funnel Event Counts')).toBeInTheDocument();
  });
});
