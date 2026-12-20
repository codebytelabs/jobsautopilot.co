// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildScreeningAnswers } from '@ja/core/tailoring';
import { DEFAULT_ANSWER_VAULT, type AutopilotWorkspaceState, type PortalJob, type ProfileLoop } from '@ja/core/types';
import { GET as guestQuotaGet } from '../src/app/api/public/guest-quota/route';
import { BillingShell } from '../src/components/billing/billing-shell';
import { AnswerVaultPanel } from '../src/components/cv-studio/answer-vault-panel';
import { OnboardingWizard } from '../src/components/onboarding-v2/onboarding-wizard';
import { ProfilesStudio } from '../src/components/profiles/profiles-studio';
import { ProfilesTrackPane } from '../src/components/workspace-studio/profiles-track-pane';
import { AutopilotProvider, useAutopilot } from '../src/lib/autopilot/autopilot-provider';
import { STORAGE_KEY } from '../src/lib/autopilot/cloud-sync';
import { EMPTY_BASE_CV } from '../src/lib/autopilot/seed-state';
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
      expect(container.textContent).toMatch(/1 of 3 used · 2 free exports left on\s+Free Explorer/);
    });
    expect(screen.getByText(/Guest allowance is tracked per browser/i)).toBeInTheDocument();
    expect(screen.getByText(/Viewing billing never starts a trial or debits quota/i)).toBeInTheDocument();
    expect(container.textContent).not.toContain('Free Forever');
  });
});

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/onboarding',
  useRouter: (): { push: () => void } => ({ push: vi.fn() }),
}));

function makeLoop(id: string, name: string, isActive: boolean, countries: string[] = ['SG']): ProfileLoop {
  return {
    id, name, roleTitles: [name], targetCountries: countries, workModes: ['remote'], minSalaryUsd: 140000,
    currency: 'SGD', stretchMode: 'smart_restitch', autopilotMode: 'dream_review', dreamThreshold: 92,
    dailyLimit: 10, visaSponsorshipNeeded: false, isActive, highlightedSkills: ['TypeScript'],
    accentAngle: `Focus on ${name}`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function makePortalJob(id: string, countryCode: string, location: string): PortalJob {
  return {
    id, title: 'Staff Engineer', company: 'Acme', location, countryCode, workMode: 'onsite',
    salaryLabel: 'SGD 150k', salaryMinUsd: 150000, atsProvider: 'Ashby',
    directAutoApplySupported: false, hasCaptchaOrLoginWall: false, visaFriendly: false,
    verifiedActive: true, postedAgo: 'Today', matchedLoopId: 'l-1', matchScore: 90,
    matchReasons: ['Skills'], requiredSkills: ['TypeScript'],
    descriptionSummary: 'Build distributed systems.',
    sourceUrl: `https://jobs.ashbyhq.com/acme/${id}`, status: 'queued',
  };
}

function makeSeedWorkspace(loops: ProfileLoop[]): AutopilotWorkspaceState {
  return {
    baseCv: { ...EMPTY_BASE_CV, fullName: 'Sora Lim', headline: 'Staff Engineer', email: 'sora@example.com', location: 'Singapore', skills: ['TypeScript'], sourceFileName: 'sora.pdf', updatedAt: '2026-12-01T00:00:00.000Z', experiences: [{ id: 'e1', roleTitle: 'Staff Engineer', company: 'Acme', period: '2022–Present', location: 'Singapore', bullets: ['Built platform.'] }] },
    loops, jobs: [], applications: [], activityFeed: [],
    settings: { masterAutopilotEnabled: false, dailyApplicationCap: 10, dreamRoleThreshold: 92, holdDreamRolesForReview: true, pauseOnCaptchaOrLogin: true, preferVisaSponsors: false, blockedCompanies: [], inboundTrackingEmail: '', onboardingCompleted: true, lastCycleAtLabel: 'Now' },
    answerVault: { ...DEFAULT_ANSWER_VAULT },
    schemaVersion: 2, workspaceKind: 'pilot',
  };
}

function QuotaProbe() {
  const ctx = useAutopilot();
  return (
    <div>
      <pre data-testid="uat3-state">{JSON.stringify(ctx.state)}</pre>
      <button type="button" onClick={() => { ctx.createLoop({ ...makeLoop('tmp', 'Extra', true), }); }}>add-active</button>
      <button type="button" onClick={() => { ctx.createLoop({ ...makeLoop('tmp2', 'Extra Paused', false), }); }}>add-paused</button>
      <button type="button" onClick={() => { ctx.toggleLoopActive('l-2'); }}>toggle-l2</button>
      <button type="button" onClick={() => { ctx.updateLoop('l-2', { isActive: true }); }}>activate-l2</button>
      <button type="button" onClick={() => { ctx.activateSuggestedLoop(makeLoop('sug-3', 'Suggested 3', true)); }}>add-suggested</button>
      <button type="button" onClick={() => { ctx.completeOnboarding({ baseCv: ctx.state.baseCv, loops: [makeLoop('o-1', 'One', true), makeLoop('o-2', 'Two', true), makeLoop('o-3', 'Three', true)], settings: { onboardingCompleted: true } }); }}>complete-3-active</button>
    </div>
  );
}

describe('UAT-3 strict provider quota enforcement & work-auth vault sync', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true, authenticated: false }), { status: 200 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('strictly blocks 3rd profile and 2nd active loop across provider mutations and ProfilesTrackPane', () => {
    const blocked: unknown[] = [];
    const onBlocked = (e: Event): void => { blocked.push((e as CustomEvent).detail); };
    window.addEventListener('ja:quota-blocked', onBlocked);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeSeedWorkspace([makeLoop('l-1', 'Loop 1', true), makeLoop('l-2', 'Loop 2', false)])));
    render(<AutopilotProvider><ProfilesTrackPane selectedLoopId="l-1" onSelectLoop={vi.fn()} /><QuotaProbe /></AutopilotProvider>);

    const read = (): AutopilotWorkspaceState => JSON.parse(screen.getByTestId('uat3-state').textContent ?? '{}') as AutopilotWorkspaceState;
    expect(screen.getByText(/2\/2 profiles · 1\/1 active/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Add$/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'add-active' }));
    fireEvent.click(screen.getByRole('button', { name: 'add-paused' }));
    fireEvent.click(screen.getByRole('button', { name: 'toggle-l2' }));
    fireEvent.click(screen.getByRole('button', { name: 'activate-l2' }));
    fireEvent.click(screen.getByRole('button', { name: 'add-suggested' }));
    expect(read().loops).toHaveLength(2);
    expect(read().loops.filter((l) => l.isActive)).toHaveLength(1);
    expect(blocked.length).toBeGreaterThanOrEqual(5);

    fireEvent.click(screen.getByRole('button', { name: 'complete-3-active' }));
    expect(read().loops).toHaveLength(2);
    expect(read().loops.filter((l) => l.isActive)).toHaveLength(1);
    window.removeEventListener('ja:quota-blocked', onBlocked);
  });

  it('saves explicit SG attestation in AnswerVaultPanel and resolves SG Q&A while US stays Needs your answer', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeSeedWorkspace([makeLoop('l-1', 'SG Track', true, ['SG'])])));
    render(<AutopilotProvider><AnswerVaultPanel /><QuotaProbe /></AutopilotProvider>);

    fireEvent.change(screen.getByLabelText(/Attestation country/i), { target: { value: 'SG' } });
    fireEvent.change(screen.getByLabelText(/Authorized now/i), { target: { value: 'yes' } });
    fireEvent.change(screen.getByLabelText(/Needs sponsorship/i), { target: { value: 'no' } });
    fireEvent.click(screen.getByRole('button', { name: /Save attestation/i }));

    const saved = JSON.parse(screen.getByTestId('uat3-state').textContent ?? '{}') as AutopilotWorkspaceState;
    expect(saved.answerVault?.workAuthByCountry?.SG).toMatchObject({ authorizedNow: true, needsSponsorship: false });
    expect(saved.answerVault?.workAuthByCountry?.US).toBeUndefined();

    const sgVisa = buildScreeningAnswers({ baseCv: saved.baseCv, loop: saved.loops[0], job: makePortalJob('j-sg', 'SG', 'Singapore'), vault: saved.answerVault }).find((q) => q.id.startsWith('qa-visa::'));
    const usVisa = buildScreeningAnswers({ baseCv: saved.baseCv, loop: saved.loops[0], job: makePortalJob('j-us', 'US', 'San Francisco, CA'), vault: saved.answerVault }).find((q) => q.id.startsWith('qa-visa::'));
    expect(sgVisa?.answer).toMatch(/authorized to work in SG; does not require sponsorship in SG/i);
    expect(sgVisa?.answer).not.toMatch(/Needs your answer/i);
    expect(usVisa?.answer).toMatch(/Needs your answer/i);
  });

  it('saves explicit SG attestation in OnboardingWizard without guessing unattested US', () => {
    render(<AutopilotProvider><OnboardingWizard /><QuotaProbe /></AutopilotProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Quick manual form/i }));
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Sora Lim' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'sora@example.com' } });
    fireEvent.change(screen.getByLabelText(/Current \/ target role/i), { target: { value: 'Staff Engineer' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply quick profile/i }));

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.change(screen.getByLabelText(/Authorized to work in SG/i), { target: { value: 'yes' } });
    fireEvent.change(screen.getByLabelText(/Requires visa sponsorship in SG/i), { target: { value: 'no' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save & Start My Autopilot/i }));

    const saved = JSON.parse(screen.getByTestId('uat3-state').textContent ?? '{}') as AutopilotWorkspaceState;
    expect(saved.answerVault?.workAuthByCountry?.SG).toMatchObject({ authorizedNow: true, needsSponsorship: false });
    expect(saved.answerVault?.workAuthByCountry?.US).toBeUndefined();
    const sgVisa = buildScreeningAnswers({ baseCv: saved.baseCv, loop: saved.loops[0], job: makePortalJob('j-sg', 'SG', 'Singapore'), vault: saved.answerVault }).find((q) => q.id.startsWith('qa-visa::'));
    const usVisa = buildScreeningAnswers({ baseCv: saved.baseCv, loop: saved.loops[0], job: makePortalJob('j-us', 'US', 'New York, NY'), vault: saved.answerVault }).find((q) => q.id.startsWith('qa-visa::'));
    expect(sgVisa?.answer).toMatch(/authorized to work in SG; does not require sponsorship in SG/i);
    expect(usVisa?.answer).toMatch(/Needs your answer/i);
  });

  it('remediates legacy 3/2 profiles & 3/1 active loops on hydration without deleting profiles and supports Remove profile', () => {
    const legacy = {
      ...makeSeedWorkspace([
        makeLoop('l-1', 'Loop 1', true),
        makeLoop('l-2', 'Loop 2', true),
        makeLoop('l-3', 'Loop 3', true),
      ]),
      jobs: [{ ...makePortalJob('j-legacy', 'SG', 'Singapore'), matchedLoopId: 'l-1' }],
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    render(<AutopilotProvider><ProfilesStudio /><QuotaProbe /></AutopilotProvider>);

    const read = (): AutopilotWorkspaceState => JSON.parse(screen.getByTestId('uat3-state').textContent ?? '{}') as AutopilotWorkspaceState;
    expect(read().loops).toHaveLength(3);
    expect(read().loops.filter((l) => l.isActive)).toHaveLength(1);
    const header = screen.getByRole('banner');
    expect(header.textContent).toMatch(/3\/2\s*saved profiles/);
    expect(header.textContent).toMatch(/1\/1\s*active loops/);
    expect(
      screen.getByText(/Your workspace has 3\/2 saved profiles from an earlier session\. Remove 1 profile\(s\) below to get back within the free limit, or continue editing existing profiles\./i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Remove profile/i }));
    expect(read().loops).toHaveLength(2);
    expect(read().jobs[0]?.matchedLoopId).toBe('l-2');
    expect(screen.queryByText(/from an earlier session/i)).toBeNull();
  });

  it('reports current 2/2 usage (not 3/2) when blocking a 3rd profile in ProfilesStudio', () => {
    const blocked: Array<{ error?: string; used?: number; limit?: number }> = [];
    const onBlocked = (e: Event): void => { blocked.push((e as CustomEvent<{ error?: string; used?: number; limit?: number }>).detail); };
    window.addEventListener('ja:quota-blocked', onBlocked);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeSeedWorkspace([makeLoop('l-1', 'Loop 1', true), makeLoop('l-2', 'Loop 2', false)])));
    render(<AutopilotProvider><ProfilesStudio /><QuotaProbe /></AutopilotProvider>);

    fireEvent.click(screen.getByRole('button', { name: /Add Role Profile/i }));
    fireEvent.change(screen.getByLabelText(/New role profile name/i), { target: { value: 'Third Loop' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Profile/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Usage:\s*2\/2/);

    fireEvent.click(screen.getByRole('button', { name: 'add-paused' }));
    expect(blocked.some((b) => b.error === 'ROLE_PROFILE_LIMIT_EXCEEDED' && b.used === 2 && b.limit === 2)).toBe(true);
    window.removeEventListener('ja:quota-blocked', onBlocked);
  });
});
