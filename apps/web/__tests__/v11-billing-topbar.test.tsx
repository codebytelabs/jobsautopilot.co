// @vitest-environment jsdom
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { AutopilotWorkspaceState, PortalJob } from '@ja/core/types';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as checkoutPost } from '../src/app/api/v1/billing/checkout/route';
import { BillingShell } from '../src/components/billing/billing-shell';
import { PricingCards } from '../src/components/billing/pricing-cards';
import { RefundRequestDialog } from '../src/components/billing/refund-request-dialog';
import { JobsPortalView } from '../src/components/jobs-portal/jobs-portal-view';
import { AppTopbar } from '../src/components/shell/app-topbar';
import { signInternalEngineJwt } from '../src/lib/auth/jwt';
import { AutopilotProvider } from '../src/lib/autopilot/autopilot-provider';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import { EntitlementProvider } from '../src/lib/billing/entitlement-provider';
import { PLANS } from '../src/lib/billing/plans';
import type { LiveJobDto } from '../src/lib/jobs/live-types';

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/billing',
  useRouter: (): { push: ReturnType<typeof vi.fn> } => ({ push: vi.fn() }),
}));

const LEGACY_FREE_LABEL = 'Aim' + ' Free';

function stubGuestQuotaFetch(used = 1, limit = 3, liveDtos: LiveJobDto[] = []): ReturnType<typeof vi.fn> {
  const remaining = Math.max(0, limit - used);
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/api/v1/billing/entitlement')) {
      return new Response(JSON.stringify({ error: 'UNAUTHORIZED' }), { status: 401 });
    }
    if (url.includes('/api/public/guest-quota')) {
      return new Response(
        JSON.stringify({
          ok: true,
          authenticated: false,
          hasGuestCookie: used > 0,
          downloadsUsed: used,
          downloadsLimit: limit,
          downloadsRemaining: remaining,
          guest: { downloadsUsed: used, downloadsLimit: limit, downloadsRemaining: remaining },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.includes('/api/public/jobs/live')) {
      return new Response(
        JSON.stringify({
          ok: true,
          fetchedAt: '2026-12-19T09:00:00.000Z',
          boards: Array.from({ length: 18 }, (_, i) => `b${i}`),
          jobs: liveDtos,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({ ok: true, persistence: 'demo' }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('V11-02 Brand Parity (Free Explorer)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses Free Explorer across PLANS, checkout, refund dialog, and pricing cards', async () => {
    expect(PLANS.aim_free.label).toBe('Free Explorer');
    const token = signInternalEngineJwt('44444444-4444-4444-8444-444444444444', 'req-v11-free');
    const res = await checkoutPost(
      new Request('http://localhost/api/v1/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan_id: 'aim_free', provider: 'stripe' }),
      }),
    );
    expect(res.status).toBe(400);
    const bodyText = JSON.stringify(await res.json());
    expect(bodyText).toContain('Free Explorer');
    expect(bodyText).not.toContain(LEGACY_FREE_LABEL);

    const { container } = render(
      <RefundRequestDialog onSubmit={async () => ({ outcome: 'refund' })} />,
    );
    await act(async () => {
      screen.getByRole('button', { name: 'Request refund' }).click();
    });
    await act(async () => {
      screen.getByRole('button', { name: 'Confirm' }).click();
    });
    expect(screen.getByRole('status').textContent).toContain('Free Explorer');
    expect(container.textContent).not.toContain(LEGACY_FREE_LABEL);

    const cards = render(<PricingCards currentPlanId="aim_free" />);
    expect(cards.container.textContent).toContain('120 exports');
    expect(cards.container.textContent).toContain('360 exports');
    expect(cards.container.textContent).toContain('150 exports/mo');
  });
});

describe('V11-02 BillingShell guest-safe quotas, Closed Beta banner & plan cards', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('never calls /api/v1/billing/entitlement for guests, matches topbar quotas, and renders Closed Beta + export counts', async () => {
    const workspaceWithOneLoop: AutopilotWorkspaceState = {
      ...createCleanWorkspaceState(INITIAL_AUTOPILOT_STATE.baseCv, [INITIAL_AUTOPILOT_STATE.loops[0]!]),
    };
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(workspaceWithOneLoop));
    const fetchMock = stubGuestQuotaFetch(1, 3);

    const { container } = render(
      <AutopilotProvider>
        <EntitlementProvider>
          <AppTopbar />
          <BillingShell stripeLive={false} razorpayLive={false} />
        </EntitlementProvider>
      </AutopilotProvider>,
    );

    await waitFor(() => {
      expect(container.textContent).toMatch(/2\/3\s+free/);
    });

    const calledUrls = fetchMock.mock.calls.map(([input]) => (typeof input === 'string' ? input : input.toString()));
    expect(calledUrls.some((u) => u.includes('/api/v1/billing/entitlement'))).toBe(false);
    expect(calledUrls.some((u) => u.includes('/api/public/guest-quota'))).toBe(true);

    expect(container.textContent).toMatch(/1 of 3\s+used · 2\s+free exports left on\s+Free Explorer/);
    expect(container.textContent).toMatch(/2\/3\s+free exports left/);
    expect(container.textContent?.match(/Profiles\s+1\/2/g)?.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Closed Beta \(preview, no charge\)\. Free Explorer exports are live now/i)).toBeInTheDocument();
    expect(screen.queryByText(/Local Preview Mode/i)).toBeNull();
    expect(screen.queryByText(/keys not configured/i)).toBeNull();
    expect(container.textContent).not.toContain(LEGACY_FREE_LABEL);

    expect(screen.getByText('3 exports')).toBeInTheDocument();
    expect(screen.getByText('50 exports/mo')).toBeInTheDocument();
    expect(screen.getByText('120 exports')).toBeInTheDocument();
    expect(screen.getByText('360 exports')).toBeInTheDocument();
    expect(screen.getByText('150 exports/mo')).toBeInTheDocument();
  });

  it('works standalone without EntitlementProvider via /api/public/guest-quota with zero 401 calls', async () => {
    const fetchMock = stubGuestQuotaFetch(2, 3);
    const { container } = render(<BillingShell />);

    await waitFor(() => {
      expect(container.textContent).toMatch(/2 of 3\s+used · 1\s+free exports left on\s+Free Explorer/);
    });

    const calledUrls = fetchMock.mock.calls.map(([input]) => (typeof input === 'string' ? input : input.toString()));
    expect(calledUrls.some((u) => u.includes('/api/v1/billing/entitlement'))).toBe(false);
    expect(calledUrls.some((u) => u.includes('/api/public/guest-quota'))).toBe(true);
    expect(container.textContent).toMatch(/1\/3\s+free exports left/);
  });
});

describe('V11-02 AppTopbar 1280px responsive layout', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders left status pills inside min-w-0 flex-1 overflow container and non-colliding action bar', async () => {
    stubGuestQuotaFetch(0, 3);
    const { container } = render(
      <AutopilotProvider>
        <EntitlementProvider>
          <AppTopbar />
        </EntitlementProvider>
      </AutopilotProvider>,
    );

    await waitFor(() => {
      expect(container.textContent).toMatch(/3\/3\s+free/);
    });
    expect(screen.getByRole('button', { name: /Autopilot Paused/i })).toBeInTheDocument();
    expect(container.textContent).toMatch(/Profiles\s+0\/2/);
    expect(screen.getByRole('button', { name: /Search \/ Jump/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run.*Cycle/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ New Loop/i })).toBeInTheDocument();

    const leftStrip = container.querySelector('.min-w-0.flex-1.items-center');
    expect(leftStrip).not.toBeNull();
    expect(leftStrip?.className).toContain('overflow-x-auto');
  });
});

describe('V11-02 JobsPortalView open counter and live score alignment', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('counts unapplied live jobs as open roles and aligns matchScore with scoreJobAgainstLoop', async () => {
    const activeLoop = INITIAL_AUTOPILOT_STATE.loops[0]!;
    const liveDto: LiveJobDto = {
      id: 'live-gh-stripe-99',
      title: 'Senior Backend Systems Engineer',
      company: 'Stripe',
      location: 'Remote',
      countryCode: 'US',
      workMode: 'remote',
      atsProvider: 'Greenhouse',
      visaFriendly: true,
      postedAgo: '2h ago',
      skills: ['Go', 'Kafka', 'PostgreSQL'],
      summary: 'Build resilient distributed Go, Kafka, and PostgreSQL settlement services.',
      sourceUrl: 'https://boards.greenhouse.io/stripe/jobs/99',
    };
    const liveJob: PortalJob = {
      ...INITIAL_AUTOPILOT_STATE.jobs[0]!,
      id: liveDto.id,
      title: liveDto.title,
      company: liveDto.company,
      location: liveDto.location,
      countryCode: liveDto.countryCode,
      workMode: liveDto.workMode,
      salaryLabel: 'Not listed',
      salaryMinUsd: 0,
      visaFriendly: false,
      verifiedActive: false,
      requiredSkills: liveDto.skills,
      descriptionSummary: liveDto.summary,
      sourceUrl: liveDto.sourceUrl,
      matchedLoopId: activeLoop.id,
      matchScore: 41,
      status: 'discovered',
      posting: {
        sourceKind: 'official_ats',
        postingKey: 'greenhouse:stripe:99',
        applyUrl: liveDto.sourceUrl,
        checkedAt: null,
        publication: 'unknown',
        workMode: 'remote',
        countryCodes: [],
        remoteEligibility: { kind: 'unknown', countryCodes: [] },
        sponsorship: 'unknown',
        salary: null,
      },
    };
    const expectedScore = scoreJobAgainstLoop(INITIAL_AUTOPILOT_STATE.baseCv, activeLoop, liveJob).score;
    expect(expectedScore).not.toBe(41);

    stubGuestQuotaFetch(0, 3, [liveDto]);
    const state: AutopilotWorkspaceState = {
      ...createCleanWorkspaceState(INITIAL_AUTOPILOT_STATE.baseCv, [activeLoop]),
      jobs: [liveJob],
    };
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(state));

    render(
      <AutopilotProvider>
        <JobsPortalView />
      </AutopilotProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/1 shown \(1 open, 1 synced across 18 boards\)/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/0 open/i)).toBeNull();
    expect(screen.getAllByText(`${expectedScore}%`).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('41%')).toBeNull();
  });
});
