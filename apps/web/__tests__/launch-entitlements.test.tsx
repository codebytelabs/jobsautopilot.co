// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as guestQuotaGet } from '../src/app/api/public/guest-quota/route';
import { BillingShell } from '../src/components/billing/billing-shell';
import { signInternalEngineJwt } from '../src/lib/auth/jwt';
import { getEntitlementStatus } from '../src/lib/billing/entitlement-service';
import { resetBillingStoreForTests } from '../src/lib/billing/entitlements';
import { gateExport } from '../src/lib/billing/export-gate';
import { buildGuestMeterSetCookieHeader, createFreshGuestMeterPayload } from '../src/lib/billing/guest-meter';
import { getPlan, PLANS } from '../src/lib/billing/plans';
import {
  checkWorkspaceQuotaTransition,
  serializeCrossTabExport,
  shouldStartTrialOnActivation,
  type QuotaCheckSnapshot,
} from '../src/lib/billing/quota-guard';

const USER_ID = '77777777-7777-4777-8777-777777777777';

function freeSnapshot(overrides: Partial<QuotaCheckSnapshot> = {}): QuotaCheckSnapshot {
  const free = getPlan('aim_free');
  return {
    planId: 'aim_free',
    roleProfilesLimit: free.roleProfilesLimit,
    activeLoopsLimit: free.activeLoopsLimit,
    trialStartedAt: null,
    trialEndsAt: null,
    ...overrides,
  };
}

describe('LR-04 quota-guard pure transitions', () => {
  it('enforces 2 saved Role Profiles and 1 active loop with typed denials', () => {
    const snap = freeSnapshot();

    const addSecond = checkWorkspaceQuotaTransition({
      before: { loops: [{ id: 'p1', isActive: true }], masterAutopilotEnabled: true },
      after: {
        loops: [
          { id: 'p1', isActive: true },
          { id: 'p2', isActive: false },
        ],
        masterAutopilotEnabled: true,
      },
      snapshot: snap,
    });
    expect(addSecond).toEqual({ allowed: true });

    const addThird = checkWorkspaceQuotaTransition({
      before: {
        loops: [
          { id: 'p1', isActive: true },
          { id: 'p2', isActive: false },
        ],
        masterAutopilotEnabled: true,
      },
      after: {
        loops: [
          { id: 'p1', isActive: true },
          { id: 'p2', isActive: false },
          { id: 'p3', isActive: false },
        ],
        masterAutopilotEnabled: true,
      },
      snapshot: snap,
    });
    expect(addThird).toMatchObject({
      allowed: false,
      code: 'ROLE_PROFILE_LIMIT_EXCEEDED',
      used: 3,
      limit: 2,
    });
    if (!addThird.allowed) expect(addThird.message.length).toBeGreaterThan(0);

    const activateSecond = checkWorkspaceQuotaTransition({
      before: {
        loops: [
          { id: 'p1', isActive: true },
          { id: 'p2', isActive: false },
        ],
        masterAutopilotEnabled: true,
      },
      after: {
        loops: [
          { id: 'p1', isActive: true },
          { id: 'p2', isActive: true },
        ],
        masterAutopilotEnabled: true,
      },
      snapshot: snap,
    });
    expect(activateSecond).toMatchObject({
      allowed: false,
      code: 'ACTIVE_LOOP_LIMIT_EXCEEDED',
      used: 2,
      limit: 1,
    });
  });

  it('allows edit/remove/deactivate on over-limit workspace while blocking add/widen', () => {
    const snap = freeSnapshot();
    const overLimitBefore = {
      loops: [
        { id: 'p1', isActive: true },
        { id: 'p2', isActive: true },
        { id: 'p3', isActive: false },
      ],
      masterAutopilotEnabled: false,
    };

    // Editing without adding or widening is allowed (no deletion)
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: { ...overLimitBefore, loops: overLimitBefore.loops.map((l) => ({ ...l })) },
        snapshot: snap,
      }),
    ).toEqual({ allowed: true });

    // Removing one profile while still over limit is allowed
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: {
          loops: [
            { id: 'p1', isActive: true },
            { id: 'p2', isActive: true },
          ],
          masterAutopilotEnabled: false,
        },
        snapshot: snap,
      }),
    ).toEqual({ allowed: true });

    // Deactivating a loop is allowed
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: {
          loops: [
            { id: 'p1', isActive: true },
            { id: 'p2', isActive: false },
            { id: 'p3', isActive: false },
          ],
          masterAutopilotEnabled: false,
        },
        snapshot: snap,
      }),
    ).toEqual({ allowed: true });

    // Enabling master with 2 active loops is blocked until 1 loop is chosen
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: { ...overLimitBefore, masterAutopilotEnabled: true },
        snapshot: snap,
      }),
    ).toMatchObject({
      allowed: false,
      code: 'ACTIVE_LOOP_LIMIT_EXCEEDED',
      used: 2,
      limit: 1,
    });

    // Swapping in a brand new profile ID while over limit is blocked
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: {
          loops: [
            { id: 'p1', isActive: true },
            { id: 'p2', isActive: true },
            { id: 'p4', isActive: false },
          ],
          masterAutopilotEnabled: false,
        },
        snapshot: snap,
      }),
    ).toMatchObject({
      allowed: false,
      code: 'ROLE_PROFILE_LIMIT_EXCEEDED',
      used: 3,
      limit: 2,
    });

    // Adding a 4th profile is blocked
    expect(
      checkWorkspaceQuotaTransition({
        before: overLimitBefore,
        after: {
          loops: [...overLimitBefore.loops, { id: 'p4', isActive: false }],
          masterAutopilotEnabled: false,
        },
        snapshot: snap,
      }),
    ).toMatchObject({
      allowed: false,
      code: 'ROLE_PROFILE_LIMIT_EXCEEDED',
      used: 4,
      limit: 2,
    });

    // Turning master OFF while already active and over limit is allowed
    expect(
      checkWorkspaceQuotaTransition({
        before: { ...overLimitBefore, masterAutopilotEnabled: true },
        after: { ...overLimitBefore, masterAutopilotEnabled: false },
        snapshot: snap,
      }),
    ).toEqual({ allowed: true });
  });

  it('enforces 7-day trial expiry and starts trial only on first activation', () => {
    const fresh = freeSnapshot();
    expect(shouldStartTrialOnActivation(fresh, false)).toBe(false);
    expect(shouldStartTrialOnActivation(fresh, true)).toBe(true);

    const startedAt = '2026-12-01T00:00:00.000Z';
    const endsAt = '2026-12-08T00:00:00.000Z';
    const activeTrial = freeSnapshot({ trialStartedAt: startedAt, trialEndsAt: endsAt });
    expect(shouldStartTrialOnActivation(activeTrial, true)).toBe(false);

    const paid = freeSnapshot({ planId: 'sprint_30d', roleProfilesLimit: 5, activeLoopsLimit: 5 });
    expect(shouldStartTrialOnActivation(paid, true)).toBe(false);

    const expiredRes = checkWorkspaceQuotaTransition({
      before: { loops: [{ id: 'p1', isActive: true }], masterAutopilotEnabled: false },
      after: { loops: [{ id: 'p1', isActive: true }], masterAutopilotEnabled: true },
      snapshot: activeTrial,
      now: new Date('2026-12-09T00:00:00.000Z'),
    });
    expect(expiredRes).toMatchObject({
      allowed: false,
      code: 'AUTOPILOT_TRIAL_EXPIRED',
      used: 7,
      limit: 7,
    });

    // Turning master OFF after expiry remains allowed
    expect(
      checkWorkspaceQuotaTransition({
        before: { loops: [{ id: 'p1', isActive: true }], masterAutopilotEnabled: true },
        after: { loops: [{ id: 'p1', isActive: true }], masterAutopilotEnabled: false },
        snapshot: activeTrial,
        now: new Date('2026-12-09T00:00:00.000Z'),
      }),
    ).toEqual({ allowed: true });
  });
});

describe('LR-04 shared download quota, read-only checks & failed export', () => {
  beforeEach(() => {
    resetBillingStoreForTests();
  });

  afterEach(() => {
    resetBillingStoreForTests();
  });

  it('shares the 3-download allowance across PDF, DOCX, and cover letter and skips debit on failure', async () => {
    const runDebitLast = async (req: Request, format: 'pdf' | 'docx', generate: () => Promise<string>) => {
      const artifact = await generate();
      return gateExport(req, format, artifact);
    };

    // Failed generation throws before gateExport -> zero debit
    await expect(
      runDebitLast(new Request('http://localhost/export'), 'pdf', async () => {
        throw new Error('render failed');
      }),
    ).rejects.toThrow('render failed');

    const g1 = await runDebitLast(new Request('http://localhost/export'), 'pdf', async () => 'cv-pdf-1');
    expect(g1.ok).toBe(true);
    if (!g1.ok) return;
    expect(g1.headers['X-Quota-Remaining']).toBe('2');
    const c1 = g1.headers['Set-Cookie']!.split(';')[0]!;

    const g2 = await runDebitLast(
      new Request('http://localhost/export', { headers: { cookie: c1 } }),
      'docx',
      async () => 'cv-docx-2',
    );
    expect(g2.ok).toBe(true);
    if (!g2.ok) return;
    expect(g2.headers['X-Quota-Remaining']).toBe('1');
    const c2 = g2.headers['Set-Cookie']!.split(';')[0]!;

    // Cover letter shares the same counter
    const g3 = await runDebitLast(
      new Request('http://localhost/export-cover', { headers: { cookie: c2 } }),
      'pdf',
      async () => 'cover-pdf-3',
    );
    expect(g3.ok).toBe(true);
    if (!g3.ok) return;
    expect(g3.headers['X-Quota-Remaining']).toBe('0');
    const c3 = g3.headers['Set-Cookie']!.split(';')[0]!;

    // Reading guest-quota is strictly read-only (no cookie mutation, no reset)
    const readRes = await guestQuotaGet(
      new Request('http://localhost/api/public/guest-quota', { headers: { cookie: c3 } }),
    );
    expect(readRes.status).toBe(200);
    expect(readRes.headers.get('set-cookie')).toBeNull();
    const readJson = (await readRes.json()) as {
      downloadsUsed: number;
      downloadsRemaining: number;
      guest: { scope?: string };
    };
    expect(readJson.downloadsUsed).toBe(3);
    expect(readJson.downloadsRemaining).toBe(0);
    expect(readJson.guest.scope).toBe('per_browser');

    const g4 = await gateExport(
      new Request('http://localhost/export', { headers: { cookie: c3 } }),
      'docx',
      'cv-docx-4',
    );
    expect(g4.ok).toBe(false);
    if (!g4.ok) expect(g4.response.status).toBe(401);
  });

  it('does not start trial or debit quota when reading authenticated guest-quota', async () => {
    const token = signInternalEngineJwt(USER_ID, 'req-lr04-readonly');
    const res = await guestQuotaGet(
      new Request('http://localhost/api/public/guest-quota', {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toBeNull();

    const snap = await getEntitlementStatus(USER_ID);
    expect(snap.trialStartedAt).toBeNull();
    expect(snap.trialEndsAt).toBeNull();
    expect(snap.downloadsUsed).toBe(0);
    expect(snap.downloadsRemaining).toBe(3);
  });
});

describe('LR-04 cross-tab export serialization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis.navigator, 'locks', {
      value: undefined,
      configurable: true,
    });
  });

  it('uses navigator.locks when available', async () => {
    const requestMock = vi.fn(async (_name: string, cb: () => Promise<string>) => cb());
    Object.defineProperty(globalThis.navigator, 'locks', {
      value: { request: requestMock },
      configurable: true,
    });

    const result = await serializeCrossTabExport('pdf', async () => 'done');
    expect(result).toBe('done');
    expect(requestMock).toHaveBeenCalledWith('ja-export:pdf', expect.any(Function));
  });

  it('serializes concurrent exports and survives rejections in fallback mode', async () => {
    Object.defineProperty(globalThis.navigator, 'locks', {
      value: undefined,
      configurable: true,
    });
    const events: string[] = [];

    const p1 = serializeCrossTabExport('shared', async () => {
      events.push('1:start');
      await new Promise((r) => setTimeout(r, 15));
      events.push('1:end');
      return 'first';
    });
    const p2 = serializeCrossTabExport('shared', async () => {
      events.push('2:start');
      events.push('2:fail');
      throw new Error('boom');
    }).catch(() => 'caught');
    const p3 = serializeCrossTabExport('shared', async () => {
      events.push('3:start');
      events.push('3:end');
      return 'third';
    });

    const results = await Promise.all([p1, p2, p3]);
    expect(results).toEqual(['first', 'caught', 'third']);
    expect(events).toEqual(['1:start', '1:end', '2:start', '2:fail', '3:start', '3:end']);
  });
});

describe('LR-04 honest Free Explorer copy & BillingShell split', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('describes Free Explorer honestly with no monthly reset promise', () => {
    const free = PLANS.aim_free;
    expect(free.roleProfilesLimit).toBe(2);
    expect(free.activeLoopsLimit).toBe(1);
    expect(free.autopilotTrialDays).toBe(7);
    expect(free.downloadsLimit).toBe(3);
    expect(free.description).not.toMatch(/per month|\/mo|monthly reset/i);
    expect(free.description).toMatch(/combined PDF\/DOCX downloads/i);
  });

  it('discloses per-browser guest limit and read-only billing semantics', async () => {
    const payload = { ...createFreshGuestMeterPayload(), usedCount: 1 };
    const cookie = buildGuestMeterSetCookieHeader(payload).split(';')[0]!;
    expect(cookie).toContain('ja_anon_meter=');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            authenticated: false,
            hasGuestCookie: true,
            downloadsUsed: 1,
            downloadsLimit: 3,
            downloadsRemaining: 2,
            guest: { downloadsUsed: 1, downloadsLimit: 3, downloadsRemaining: 2, scope: 'per_browser' },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const { container } = render(<BillingShell />);
    await waitFor(() => {
      expect(container.textContent).toMatch(/1\/3\s+exports used on\s+Free Explorer/);
    });
    expect(screen.getByText(/Guest allowance is tracked per browser/i)).toBeInTheDocument();
    expect(screen.getByText(/Viewing billing never starts a trial or debits quota/i)).toBeInTheDocument();
    expect(container.textContent).not.toContain('Free Forever');
  });
});
