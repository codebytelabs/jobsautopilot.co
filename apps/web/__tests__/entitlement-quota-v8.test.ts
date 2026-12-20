import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as runCyclePost } from '../src/app/api/v1/autopilot/run-cycle/route';
import { PUT as statePut } from '../src/app/api/v1/autopilot/state/route';
import { POST as exportPdfPost } from '../src/app/api/public/export-pdf/route';
import { POST as exportSourcePost } from '../src/app/api/v1/export/source/route';
import { signInternalEngineJwt } from '../src/lib/auth/jwt';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import { buildTailoredCvDocument } from '../src/lib/cv/build-docx-payload';
import {
  applyBillingWebhookEvent,
  assertAutopilotEligible,
  assertProfileLimit,
  consumeDownloadQuota,
  reconcileGuestDownloads,
} from '../src/lib/billing/entitlement-service';
import { createEntitlementStore, resetBillingStoreForTests } from '../src/lib/billing/entitlements';
import { gateExport } from '../src/lib/billing/export-gate';
import {
  buildGuestAuthRequiredBody,
  buildGuestMeterSetCookieHeader,
  createFreshGuestMeterPayload,
  inspectGuestMeterCookie,
  signGuestMeter,
  verifyGuestMeter,
} from '../src/lib/billing/guest-meter';

const USER_ID = '55555555-5555-4555-8555-555555555555';

function makeAuthHeaders(userId = USER_ID): HeadersInit {
  const token = signInternalEngineJwt(userId, 'req-v8-quota-test');
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${token}`,
  };
}

function buildState(loopActiveFlags: boolean[], masterAutopilotEnabled: boolean) {
  const base = createCleanWorkspaceState(INITIAL_AUTOPILOT_STATE.baseCv, []);
  const loops = loopActiveFlags.map((isActive, idx) => ({
    ...INITIAL_AUTOPILOT_STATE.loops[0]!,
    id: `loop-${idx + 1}`,
    name: `Role Profile ${idx + 1}`,
    isActive,
  }));
  return {
    ...base,
    loops,
    settings: {
      ...base.settings,
      masterAutopilotEnabled,
    },
  };
}

describe('guest meter cookie', () => {
  it('round-trips a signed payload and rejects tampering', () => {
    const token = signGuestMeter(createFreshGuestMeterPayload());
    expect(verifyGuestMeter(token)).not.toBeNull();
    expect(verifyGuestMeter(`${token}x`)).toBeNull();
  });

  it('inspects a cookie from a request', () => {
    const p = { ...createFreshGuestMeterPayload(), usedCount: 1 };
    const cookie = buildGuestMeterSetCookieHeader(p).split(';')[0]!;
    const res = inspectGuestMeterCookie(new Request('http://x', { headers: { cookie } }));
    expect(res.status).toBe('valid');
  });

  it('auth-required body shape', () => {
    expect(buildGuestAuthRequiredBody()).toEqual({
      error: 'AUTH_REQUIRED_FOR_MORE_EXPORTS',
      freeDownloadsRemaining: 0,
      loginRequired: true,
    });
  });
});

describe('guest & authenticated export gate', () => {
  beforeEach(() => {
    resetBillingStoreForTests();
  });

  afterEach(() => {
    resetBillingStoreForTests();
  });

  it('allows three free guest exports, then blocks fourth', async () => {
    const first = await gateExport(new Request('http://x'), 'pdf', 'a');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.headers['X-Quota-Remaining']).toBe('2');
    const c1 = first.headers['Set-Cookie']!.split(';')[0]!;
    const second = await gateExport(new Request('http://x', { headers: { cookie: c1 } }), 'docx', 'b');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.headers['X-Quota-Remaining']).toBe('1');
    const c2 = second.headers['Set-Cookie']!.split(';')[0]!;
    const third = await gateExport(new Request('http://x', { headers: { cookie: c2 } }), 'pdf', 'c');
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.headers['X-Quota-Remaining']).toBe('0');
    const c3 = third.headers['Set-Cookie']!.split(';')[0]!;
    const fourth = await gateExport(new Request('http://x', { headers: { cookie: c3 } }), 'pdf', 'd');
    expect(fourth.ok).toBe(false);
    if (!fourth.ok) expect(fourth.response.status).toBe(401);
  });

  it('enforces 3-download cap with 15-min SHA-256 dedup and structured 402', async () => {
    const store = createEntitlementStore();
    const t0 = new Date('2026-12-08T10:00:00.000Z');
    for (const sha of ['sha-1', 'sha-2', 'sha-3']) {
      const res = await consumeDownloadQuota({ userId: USER_ID, kind: 'cv_download', format: 'pdf', artifactSha256: sha, now: t0 }, { store });
      expect(res.allowed).toBe(true);
    }
    const dedup = await consumeDownloadQuota(
      { userId: USER_ID, kind: 'cv_download', format: 'pdf', artifactSha256: 'sha-3', now: new Date(t0.getTime() + 5 * 60 * 1000) },
      { store },
    );
    expect(dedup.allowed).toBe(true);
    if (dedup.allowed) expect(dedup.deduped).toBe(true);

    const blocked = await consumeDownloadQuota({ userId: USER_ID, kind: 'cv_download', format: 'pdf', artifactSha256: 'sha-4', now: t0 }, { store });
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.status).toBe(402);
      expect(blocked.errorBody.code).toBe('QUOTA_EXCEEDED');
      expect(blocked.errorBody.upgradeOptions.length).toBeGreaterThan(0);
      expect(blocked.errorBody.freeAlternatives).toContain('browser_print');
    }
  });

  it('reconciles guest download once per anonId', async () => {
    const store = createEntitlementStore();
    const first = await reconcileGuestDownloads({ userId: USER_ID, anonId: 'anon-12345678', usedCount: 1 }, { store });
    expect(first.reconciled).toBe(true);
    expect(first.addedCount).toBe(1);
    const second = await reconcileGuestDownloads({ userId: USER_ID, anonId: 'anon-12345678', usedCount: 1 }, { store });
    expect(second.alreadyReconciled).toBe(true);
    expect(second.addedCount).toBe(0);
  });

  it('returns X-CV-Renderer, X-CV-Page-Count, and X-Quota-Remaining on export routes', async () => {
    const pdfRes = await exportPdfPost(
      new Request('http://localhost/api/public/export-pdf', {
        method: 'POST',
        headers: makeAuthHeaders(),
        body: JSON.stringify({
          application: INITIAL_AUTOPILOT_STATE.applications[0],
          baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
        }),
      }),
    );
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('X-CV-Renderer')).toBeTruthy();
    expect(Number(pdfRes.headers.get('X-CV-Page-Count'))).toBeGreaterThanOrEqual(1);
    expect(pdfRes.headers.get('X-Quota-Remaining')).toBe('2');

    const doc = buildTailoredCvDocument(
      INITIAL_AUTOPILOT_STATE.applications[0]!,
      INITIAL_AUTOPILOT_STATE.baseCv,
    );
    const prevMode = process.env['JA_RELEASE_MODE'];
    process.env['JA_RELEASE_MODE'] = 'public_free';
    try {
      const texRes = await exportSourcePost(
        new Request('http://localhost/api/v1/export/source', {
          method: 'POST',
          headers: makeAuthHeaders(),
          body: JSON.stringify({ format: 'tex', document: doc }),
        }),
      );
      expect(texRes.status).toBe(200);
      expect(texRes.headers.get('X-Quota-Remaining')).toBe('1');
    } finally {
      if (prevMode === undefined) delete process.env['JA_RELEASE_MODE'];
      else process.env['JA_RELEASE_MODE'] = prevMode;
    }
  });
});

describe('V8 Role Profile limit & 7-day Autopilot trial', () => {
  beforeEach(() => {
    resetBillingStoreForTests();
  });

  afterEach(() => {
    resetBillingStoreForTests();
  });

  it('caps Free Explorer at 2 distinct Role Profiles', async () => {
    const store = createEntitlementStore();
    const ok2 = await assertProfileLimit({ userId: USER_ID, roleProfilesCount: 2 }, { store });
    expect(ok2.allowed).toBe(true);
    const fail3 = await assertProfileLimit({ userId: USER_ID, roleProfilesCount: 3 }, { store });
    expect(fail3.allowed).toBe(false);
    if (!fail3.allowed) {
      expect(fail3.status).toBe(402);
      expect(fail3.errorBody.error).toBe('ROLE_PROFILE_LIMIT_EXCEEDED');
      expect(fail3.errorBody.code).toBe('QUOTA_EXCEEDED');
    }
  });

  it('caps Free Explorer at 1 active Autopilot loop and enforces immutable 7-day trial', async () => {
    const store = createEntitlementStore();
    const day0 = new Date('2026-12-01T00:00:00.000Z');
    const day3 = new Date('2026-12-04T00:00:00.000Z');
    const day8 = new Date('2026-12-09T00:00:00.000Z');

    const twoLoops = await assertAutopilotEligible(
      { userId: USER_ID, activeLoopsCount: 2, masterAutopilotEnabled: true, now: day0 },
      { store },
    );
    expect(twoLoops.allowed).toBe(false);
    if (!twoLoops.allowed) expect(twoLoops.errorBody.error).toBe('ACTIVE_LOOP_LIMIT_EXCEEDED');

    const start = await assertAutopilotEligible(
      { userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: true, now: day0 },
      { store },
    );
    expect(start.allowed).toBe(true);
    if (start.allowed) expect(start.snapshot?.trialStartedAt).toBe(day0.toISOString());

    // Toggling off and back on Day 3 preserves the original trialStartedAt
    await assertAutopilotEligible({ userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: false, now: day3 }, { store });
    const mid = await assertAutopilotEligible(
      { userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: true, now: day3 },
      { store },
    );
    expect(mid.allowed).toBe(true);
    if (mid.allowed) expect(mid.snapshot?.trialStartedAt).toBe(day0.toISOString());

    const expired = await assertAutopilotEligible(
      { userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: true, now: day8 },
      { store },
    );
    expect(expired.allowed).toBe(false);
    if (!expired.allowed) {
      expect(expired.status).toBe(402);
      expect(expired.errorBody.error).toBe('AUTOPILOT_TRIAL_EXPIRED');
      expect(expired.errorBody.code).toBe('TRIAL_EXPIRED');
    }

    // Paid upgrade unlocks multiple active loops and bypasses trial expiry
    await applyBillingWebhookEvent(
      {
        provider: 'stripe',
        providerEventId: 'evt_upgrade_v8',
        userId: USER_ID,
        planId: 'sprint_30d',
        purchasedAt: day8.toISOString(),
      },
      { store },
    );
    const paid = await assertAutopilotEligible(
      { userId: USER_ID, activeLoopsCount: 3, masterAutopilotEnabled: true, now: day8 },
      { store },
    );
    expect(paid.allowed).toBe(true);
  });

  it('enforces V8 quotas on PUT /api/v1/autopilot/state and POST /api/v1/autopilot/run-cycle', async () => {
    const putTooManyProfiles = await statePut(
      new Request('http://localhost/api/v1/autopilot/state', {
        method: 'PUT',
        headers: makeAuthHeaders(),
        body: JSON.stringify(buildState([true, false, false], false)),
      }),
    );
    expect(putTooManyProfiles.status).toBe(402);

    const putTooManyActive = await statePut(
      new Request('http://localhost/api/v1/autopilot/state', {
        method: 'PUT',
        headers: makeAuthHeaders(),
        body: JSON.stringify(buildState([true, true], true)),
      }),
    );
    expect(putTooManyActive.status).toBe(402);

    const cycleOk = await runCyclePost(
      new Request('http://localhost/api/v1/autopilot/run-cycle', {
        method: 'POST',
        headers: makeAuthHeaders(),
        body: JSON.stringify({ state: buildState([true, false], true) }),
      }),
    );
    expect(cycleOk.status).toBe(200);

    const cycleBlocked = await runCyclePost(
      new Request('http://localhost/api/v1/autopilot/run-cycle', {
        method: 'POST',
        headers: makeAuthHeaders(),
        body: JSON.stringify({ state: buildState([true, true], true) }),
      }),
    );
    expect(cycleBlocked.status).toBe(402);
  });
});
