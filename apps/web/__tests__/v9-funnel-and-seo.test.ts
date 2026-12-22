import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as guestQuotaGet } from '../src/app/api/public/guest-quota/route';
import robots from '../src/app/robots';
import sitemap from '../src/app/sitemap';
import { SoftPaywallModal } from '../src/components/billing/soft-paywall-modal';
import { signInternalEngineJwt } from '../src/lib/auth/jwt';
import { buildAuthRouteHref, sanitizeNextPath } from '../src/lib/auth/safe-next';
import { resetBillingStoreForTests } from '../src/lib/billing/entitlements';
import {
  buildGuestMeterSetCookieHeader,
  createFreshGuestMeterPayload,
} from '../src/lib/billing/guest-meter';

vi.mock('next/link', () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: unknown;
  }) => createElement('a', { href, className }, children as React.ReactNode),
}));

const USER_ID = '77777777-7777-4777-8777-777777777777';

describe('V9 SEO robots & sitemap', () => {
  it('robots() allows AI crawlers, disallows /api/, and includes sitemap URL', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const agents = rules.map((r) => r.userAgent);
    expect(agents).toEqual(
      expect.arrayContaining([
        'Googlebot',
        'Bingbot',
        'GPTBot',
        'OAI-SearchBot',
        'ChatGPT-User',
        'ClaudeBot',
        'PerplexityBot',
        'Google-Extended',
        'Applebot-Extended',
      ]),
    );
    for (const rule of rules) {
      expect(rule.allow).toBe('/');
      expect(rule.disallow).toContain('/api/');
    }
    expect(typeof config.sitemap).toBe('string');
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it('sitemap() includes core marketing, comparison, legal, and workspace routes', () => {
    const entries = sitemap();
    const urls = entries.map((e) => new URL(e.url).pathname);
    expect(urls).toEqual(
      expect.arrayContaining([
        '/',
        '/compare/aiapply',
        '/compare/jobright',
        '/pricing',
        '/privacy',
        '/terms',
        '/studio',
      ]),
    );
  });
});

describe('V9 safe ?next= redirect validation', () => {
  it('accepts safe relative paths and rejects external/protocol-relative/CRLF paths', () => {
    expect(sanitizeNextPath('/studio')).toBe('/studio');
    expect(sanitizeNextPath('/billing')).toBe('/billing');
    expect(sanitizeNextPath('/jobs?role=dba')).toBe('/jobs?role=dba');
    expect(sanitizeNextPath('https://evil.com')).toBe('/studio');
    expect(sanitizeNextPath('//evil.com')).toBe('/studio');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/studio');
    expect(sanitizeNextPath('/studio\r\nSet-Cookie: a=1')).toBe('/studio');
    expect(sanitizeNextPath(null)).toBe('/studio');
    expect(sanitizeNextPath(undefined)).toBe('/studio');
  });

  it('buildAuthRouteHref preserves next & reason when present and omits empty query', () => {
    expect(buildAuthRouteHref('/signup', null, null)).toBe('/signup');
    expect(buildAuthRouteHref('/login', '/studio', 'unlock-exports')).toBe(
      '/login?next=%2Fstudio&reason=unlock-exports',
    );
    expect(buildAuthRouteHref('/signup', 'https://evil.com', 'unlock-exports')).toBe(
      '/signup?next=%2Fstudio&reason=unlock-exports',
    );
  });
});

describe('V9 GET /api/public/guest-quota', () => {
  beforeEach(() => {
    resetBillingStoreForTests();
  });

  afterEach(() => {
    resetBillingStoreForTests();
  });

  it('returns 200 with 3 downloads remaining for fresh guest and 2 after 1 guest download', async () => {
    const freshRes = await guestQuotaGet(new Request('http://localhost/api/public/guest-quota'));
    expect(freshRes.status).toBe(200);
    const freshJson = (await freshRes.json()) as {
      ok: boolean;
      authenticated: boolean;
      hasGuestCookie: boolean;
      downloadsUsed: number;
      downloadsLimit: number;
      downloadsRemaining: number;
      guest: { downloadsUsed: number; downloadsLimit: number; downloadsRemaining: number };
    };
    expect(freshJson.ok).toBe(true);
    expect(freshJson.authenticated).toBe(false);
    expect(freshJson.hasGuestCookie).toBe(false);
    expect(freshJson.downloadsUsed).toBe(0);
    expect(freshJson.downloadsLimit).toBe(3);
    expect(freshJson.downloadsRemaining).toBe(3);
    expect(freshJson.guest.downloadsRemaining).toBe(3);

    const payload = { ...createFreshGuestMeterPayload(), usedCount: 1 };
    const cookie = buildGuestMeterSetCookieHeader(payload).split(';')[0]!;
    const afterOneRes = await guestQuotaGet(
      new Request('http://localhost/api/public/guest-quota', { headers: { cookie } }),
    );
    expect(afterOneRes.status).toBe(200);
    const afterOneJson = (await afterOneRes.json()) as typeof freshJson;
    expect(afterOneJson.authenticated).toBe(false);
    expect(afterOneJson.hasGuestCookie).toBe(true);
    expect(afterOneJson.downloadsUsed).toBe(1);
    expect(afterOneJson.downloadsLimit).toBe(3);
    expect(afterOneJson.downloadsRemaining).toBe(2);
    expect(afterOneJson.guest.downloadsRemaining).toBe(2);
  });

  it('returns 200 with authenticated entitlement when bearer token is presented', async () => {
    const token = signInternalEngineJwt(USER_ID, 'req-v9-guest-quota');
    const res = await guestQuotaGet(
      new Request('http://localhost/api/public/guest-quota', {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      authenticated: boolean;
      entitlement?: { userId: string; downloadsRemaining: number };
    };
    expect(json.ok).toBe(true);
    expect(json.authenticated).toBe(true);
    expect(json.entitlement?.userId).toBe(USER_ID);
    expect(json.entitlement?.downloadsRemaining).toBe(3);
  });
});

describe('V9 SoftPaywallModal guest-to-auth funnel links', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders /login?next=/studio&reason=unlock-exports, /signup link, reassurance copy, and never /auth', () => {
    vi.stubGlobal('React', React);
    const html = renderToStaticMarkup(
      createElement(SoftPaywallModal, {
        open: true,
        context: { reason: 'guest_signin_required' },
        onClose: () => {},
      }),
    );
    expect(html).toContain('href="/login?next=/studio&amp;reason=unlock-exports"');
    expect(html).toContain('href="/signup?next=/studio&amp;reason=unlock-exports"');
    expect(html).toContain('New here? Create free account');
    expect(html).toContain('Your uploaded CV &amp; Studio edits stay saved locally while you sign in.');
    expect(html).not.toContain('href="/auth"');
  });
});
