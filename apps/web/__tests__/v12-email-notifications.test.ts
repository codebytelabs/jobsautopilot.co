import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as cronDailyDigestGet } from '../src/app/api/cron/daily-match-digest/route';
import { POST as testEmailPost } from '../src/app/api/v1/notifications/test-email/route';
import { EmailNotificationsCard } from '../src/components/settings/email-notifications-card';
import {
  deliverMagicLink,
  magicLinkFromAddress,
  magicLinkOutbox,
  stubResendSender,
} from '../src/lib/auth/magic-link-mailer';
import { buildMatchDigestEmail } from '../src/lib/email/digest-builder';
import { clearEmailRateLimit } from '../src/lib/email/rate-limit';
import {
  clearTransactionalOutbox,
  isResendConfigured,
  sendTransactionalEmail,
  transactionalOutbox,
} from '../src/lib/email/resend-client';
import * as liveAts from '../src/lib/jobs/live-ats';

const ORIGINAL_ENV = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  CRON_SECRET: process.env.CRON_SECRET,
  DIGEST_RECIPIENT_EMAIL: process.env.DIGEST_RECIPIENT_EMAIL,
};

function restoreEnv(): void {
  for (const [key, val] of Object.entries(ORIGINAL_ENV)) {
    if (val === undefined) delete process.env[key];
    else process.env[key] = val;
  }
}

describe('V12-01 Resend transactional client & magic-link mailer', () => {
  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM_EMAIL;
    clearTransactionalOutbox();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    restoreEnv();
  });

  it('detects Resend configuration accurately and falls back to stub outbox when unset', async () => {
    expect(isResendConfigured()).toBe(false);
    process.env.RESEND_API_KEY = 're_replace_me';
    expect(isResendConfigured()).toBe(false);

    delete process.env.RESEND_API_KEY;
    const res = await sendTransactionalEmail({
      to: 'candidate@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
      text: 'Hi',
    });

    expect(res).toEqual({ ok: true, deliveryMode: 'stub', id: 'stubbed' });
    expect(transactionalOutbox()).toHaveLength(1);
    expect(transactionalOutbox()[0]?.to).toBe('candidate@example.com');
  });

  it('sends live email via Resend REST API with AbortSignal when RESEND_API_KEY is set', async () => {
    process.env.RESEND_API_KEY = 're_live_mock_key';
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    expect(isResendConfigured()).toBe(true);
    const res = await sendTransactionalEmail({
      to: 'beta@example.com',
      subject: 'Live test',
      html: '<p>Live</p>',
      text: 'Live',
    });

    expect(res).toEqual({ ok: true, deliveryMode: 'live', id: 'email_123' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_live_mock_key');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('returns structured error when Resend returns non-2xx', async () => {
    process.env.RESEND_API_KEY = 're_live_mock_key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Invalid domain' }), { status: 422 }),
      ),
    );

    const res = await sendTransactionalEmail({
      to: 'bad@example.com',
      subject: 'Fail',
      html: '<p>Fail</p>',
      text: 'Fail',
    });

    expect(res).toEqual({ ok: false, deliveryMode: 'live', error: 'Invalid domain' });
  });

  it('keeps magic-link-mailer backwards compatible and routes deliverMagicLink through sendTransactionalEmail', async () => {
    const beforeLen = magicLinkOutbox().length;
    expect(magicLinkFromAddress()).toBe('JobsAutopilot <noreply@jobsautopilot.co>');

    await deliverMagicLink({
      email: 'login@example.com',
      url: 'https://jobsautopilot.co/auth?token=abc',
      token: 'abc',
    });

    expect(magicLinkOutbox().length).toBe(beforeLen + 1);
    expect(magicLinkOutbox().at(-1)?.to).toBe('login@example.com');
    expect(transactionalOutbox().at(-1)?.html).toContain('Sign in to JobsAutopilot');

    const directStub = await stubResendSender.send({
      from: 'test@jobsautopilot.co',
      to: 'direct@example.com',
      subject: 'Test',
      text: 'Body',
    });
    expect(directStub).toEqual({ data: { id: 'stubbed' }, error: null });
  });
});

describe('V12-01 Digest builder & test-email route', () => {
  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    clearTransactionalOutbox();
    clearEmailRateLimit();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    restoreEnv();
  });

  it('builds XSS-safe HTML and plain-text digest with CV Studio links', () => {
    const digest = buildMatchDigestEmail({
      roleTitle: 'Platform <Engineer>',
      jobs: [
        {
          title: 'Staff <script>alert(1)</script> Engineer',
          company: 'Acme & Co',
          location: 'Berlin, DE',
          matchScore: 96,
          sourceUrl: 'javascript:alert(1)',
          postedAgo: '1d ago',
        },
      ],
    });

    expect(digest.jobCount).toBe(1);
    expect(digest.subject).toContain('1 fresh role');
    expect(digest.html).not.toContain('<script>');
    expect(digest.html).not.toContain('javascript:alert(1)');
    expect(digest.html).toContain('https://jobsautopilot-iota.vercel.app/studio');
    expect(digest.html).toContain('Open in CV Studio');
    expect(digest.text).toContain('96%');
    expect(digest.text).toContain('Open in CV Studio:');
  });

  it('POST /api/v1/notifications/test-email validates payload, delivers digest, and rate-limits after 5 requests', async () => {
    const invalidRes = await testEmailPost(
      new Request('http://localhost/api/v1/notifications/test-email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      }),
    );
    expect(invalidRes.status).toBe(400);

    for (let i = 0; i < 5; i += 1) {
      const okRes = await testEmailPost(
        new Request('http://localhost/api/v1/notifications/test-email', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
          body: JSON.stringify({ email: 'user@example.com', roleTitle: 'Backend Engineer' }),
        }),
      );
      expect(okRes.status).toBe(200);
      const json = (await okRes.json()) as Record<string, unknown>;
      expect(json.ok).toBe(true);
      expect(json.deliveryMode).toBe('stub');
      expect(json.recipient).toBe('user@example.com');
      expect(json.sampleCount).toBe(3);
      expect(json.configured).toBe(false);
    }

    const limitedRes = await testEmailPost(
      new Request('http://localhost/api/v1/notifications/test-email', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
        body: JSON.stringify({ email: 'user@example.com' }),
      }),
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get('Retry-After')).toBeTruthy();
  });
});

describe('V12-01 Cron daily-match-digest, vercel.json & Settings UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    restoreEnv();
  });

  it('vercel.json registers daily 08:00 UTC cron for /api/cron/daily-match-digest', () => {
    const raw = readFileSync(join(process.cwd(), 'vercel.json'), 'utf8');
    const parsed = JSON.parse(raw) as { crons: Array<{ path: string; schedule: string }> };
    expect(parsed.crons).toEqual([
      { path: '/api/cron/daily-match-digest', schedule: '0 8 * * *' },
    ]);
  });

  it('enforces CRON_SECRET and supports dryRun=1 and live/stub dispatch', async () => {
    process.env.CRON_SECRET = 'super-secret-cron-token';
    vi.spyOn(liveAts, 'getLiveJobs').mockResolvedValue({
      ok: true,
      fetchedAt: new Date().toISOString(),
      boards: [{ company: 'Linear', ok: true, count: 1 }],
      jobs: [
        {
          id: 'live-1',
          title: 'Senior Product Engineer',
          company: 'Linear',
          location: 'Remote',
          countryCode: 'US',
          workMode: 'remote',
          atsProvider: 'Ashby',
          sourceUrl: 'https://jobs.ashbyhq.com/linear/1',
          summary: 'Build fast software.',
          skills: ['TypeScript', 'React'],
          visaFriendly: false,
          postedAgo: '1d ago',
        },
      ],
    });

    const unauth = await cronDailyDigestGet(
      new Request('http://localhost/api/cron/daily-match-digest'),
    );
    expect(unauth.status).toBe(401);

    const dryRes = await cronDailyDigestGet(
      new Request('http://localhost/api/cron/daily-match-digest?dryRun=1', {
        headers: { Authorization: 'Bearer super-secret-cron-token' },
      }),
    );
    expect(dryRes.status).toBe(200);
    const dryJson = (await dryRes.json()) as Record<string, unknown>;
    expect(dryJson.ok).toBe(true);
    expect(dryJson.dryRun).toBe(true);
    expect(dryJson.freshJobsEvaluated).toBe(1);
    expect(dryJson.digestsDispatched).toBe(0);

    process.env.DIGEST_RECIPIENT_EMAIL = 'founder@example.com';
    const liveCronRes = await cronDailyDigestGet(
      new Request('http://localhost/api/cron/daily-match-digest', {
        headers: { Authorization: 'Bearer super-secret-cron-token' },
      }),
    );
    expect(liveCronRes.status).toBe(200);
    const liveCronJson = (await liveCronRes.json()) as Record<string, unknown>;
    expect(liveCronJson.digestsDispatched).toBe(1);
    expect(liveCronJson.deliveryMode).toBe('stub');
  });

  it('renders EmailNotificationsCard cleanly with cadence toggles and Send Test Digest action', () => {
    vi.stubGlobal('React', React);
    const html = renderToStaticMarkup(createElement(EmailNotificationsCard));
    expect(html).toContain('Job Match Email Digests');
    expect(html).toContain('Daily');
    expect(html).toContain('Weekly');
    expect(html).toContain('Off');
    expect(html).toContain('Send Test Digest');
  });

  it('mounts EmailNotificationsCard on /settings page', () => {
    const settingsSrc = readFileSync(
      join(process.cwd(), 'src/app/(app)/settings/page.tsx'),
      'utf8',
    );
    expect(settingsSrc).toContain('EmailNotificationsCard');
  });
});
