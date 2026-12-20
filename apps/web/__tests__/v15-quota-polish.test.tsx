// @vitest-environment jsdom
import type { AutopilotWorkspaceState } from '@ja/core/types';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutopilotKpiStrip } from '../src/components/autopilot/autopilot-kpi-strip';
import { SoftPaywallModal } from '../src/components/billing/soft-paywall-modal';
import { EmailNotificationsCard } from '../src/components/settings/email-notifications-card';
import { AppTopbar } from '../src/components/shell/app-topbar';
import { BetaFeedbackWidget } from '../src/components/shell/beta-feedback-widget';
import { CommandPaletteModal } from '../src/components/shell/command-palette';
import { ExtensionStatusPill } from '../src/components/shell/extension-status-pill';
import { AutopilotProvider } from '../src/lib/autopilot/autopilot-provider';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import { EntitlementProvider } from '../src/lib/billing/entitlement-provider';
import { gateExport } from '../src/lib/billing/export-gate';
import {
  GUEST_FREE_DOWNLOAD_LIMIT,
  GUEST_FREE_EXPORT_LIMIT,
  buildGuestAuthRequiredBody,
} from '../src/lib/billing/guest-meter';

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/studio',
  useRouter: (): { push: ReturnType<typeof vi.fn> } => ({ push: vi.fn() }),
}));

function stubGuestQuota(used = 0, limit = 3): void {
  const remaining = Math.max(0, limit - used);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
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
      return new Response(JSON.stringify({ ok: true, jobs: [], boards: [] }), { status: 200 });
    }),
  );
}

function buildTwoLoopState(email = 'arjun.mehta@example.sg'): AutopilotWorkspaceState {
  const loops = [INITIAL_AUTOPILOT_STATE.loops[0]!, INITIAL_AUTOPILOT_STATE.loops[1]!].map((loop) => ({
    ...loop,
    accentAngle: loop.accentAngle || 'Verified distributed infrastructure experience',
  }));
  const base = createCleanWorkspaceState(
    { ...INITIAL_AUTOPILOT_STATE.baseCv, fullName: 'Arjun Mehta', email },
    loops,
  );
  return {
    ...base,
    settings: { ...base.settings, inboundTrackingEmail: 'arjun.mehta@track.jobsautopilot.co' },
    applications: [],
  };
}

describe('V15-05 Unified 3-free guest export model', () => {
  it('allows 3 combined PDF and DOCX guest exports before blocking export #4 with 0 remaining', async () => {
    expect(GUEST_FREE_EXPORT_LIMIT).toBe(3);
    expect(GUEST_FREE_DOWNLOAD_LIMIT).toBe(3);
    expect(buildGuestAuthRequiredBody().freeDownloadsRemaining).toBe(0);

    const r1 = await gateExport(new Request('http://localhost'), 'pdf', 'pdf-1');
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const c1 = r1.headers['Set-Cookie']!.split(';')[0]!;

    const r2 = await gateExport(new Request('http://localhost', { headers: { cookie: c1 } }), 'docx', 'docx-2');
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const c2 = r2.headers['Set-Cookie']!.split(';')[0]!;

    const r3 = await gateExport(new Request('http://localhost', { headers: { cookie: c2 } }), 'pdf', 'pdf-3');
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    const c3 = r3.headers['Set-Cookie']!.split(';')[0]!;

    const r4 = await gateExport(new Request('http://localhost', { headers: { cookie: c3 } }), 'docx', 'docx-4');
    expect(r4.ok).toBe(false);
    if (!r4.ok) {
      expect(r4.response.status).toBe(401);
      const body = (await r4.response.json()) as { error: string; freeDownloadsRemaining: number };
      expect(body.error).toBe('AUTH_REQUIRED_FOR_MORE_EXPORTS');
      expect(body.freeDownloadsRemaining).toBe(0);
    }
  });

  it('maps exhausted guest 401 event to download_quota_exceeded instead of broken sign-in wall', async () => {
    stubGuestQuota(3, 3);
    render(
      <EntitlementProvider>
        <SoftPaywallModal />
      </EntitlementProvider>,
    );
    fireEvent(
      window,
      new CustomEvent('ja:quota-blocked', {
        detail: { status: 401, error: 'AUTH_REQUIRED_FOR_MORE_EXPORTS', freeDownloadsRemaining: 0 },
      }),
    );
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.getByText(/3\/3 free watermark-free exports used/i)).toBeInTheDocument();
    expect(screen.getByText(/3 of 3 free exports used \(0 left\)/i)).toBeInTheDocument();
  });
});

describe('V15-05 Quota labels, free profile cap & KPI accuracy', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('labels topbar exports clearly, blocks 3rd free profile for guests, and counts active Studio CVs', async () => {
    stubGuestQuota(1, 3);
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(buildTwoLoopState()));

    const { container } = render(
      <AutopilotProvider>
        <EntitlementProvider>
          <AppTopbar />
          <AutopilotKpiStrip />
          <SoftPaywallModal />
        </EntitlementProvider>
      </AutopilotProvider>,
    );

    await waitFor(() => {
      expect(container.textContent).toMatch(/2\/3\s+free exports left/i);
    });
    expect(container.textContent).toMatch(/Profiles\s+2\/2/);
    expect(screen.getByText('CVs Generated').parentElement).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: /\+ New Loop/i }));
    await waitFor(() => {
      expect(screen.getByText(/2\/2 free Role Profiles active/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { name: /Create New Role Loop/i })).toBeNull();
  });
});

describe('V15-05 Referrals discovery & minor polish fixes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('returns Warm Referrals (/referrals) first when searching Referral in CommandPalette', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
    render(<CommandPaletteModal open onOpenChange={vi.fn()} />);
    const input = screen.getByRole('combobox', { name: /Global command menu/i });
    fireEvent.change(input, { target: { value: 'Referral' } });

    const options = await screen.findAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(1);
    expect(options[0]).toHaveTextContent('Warm Referrals');
    expect(options[0]).toHaveTextContent('/referrals');
  });

  it('removes internal repo path from ExtensionStatusPill and keeps BetaFeedbackWidget compact', () => {
    render(
      <>
        <ExtensionStatusPill />
        <BetaFeedbackWidget />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Guided Apply Mode/i }));
    const dialog = screen.getByRole('dialog', { name: /Extension and Guided Apply details/i });
    expect(dialog.textContent).not.toContain('apps/extension/.output');
    expect(dialog).toHaveTextContent(/Guided Apply Mode/i);
    expect(dialog.textContent).not.toMatch(/Chrome Quick-Fill Extension/i);

    const feedbackBtn = screen.getByRole('button', { name: /Beta Feedback/i });
    expect(feedbackBtn.className).toContain('text-[11px]');
    expect(feedbackBtn.className).toContain('md:bottom-2');
    expect(feedbackBtn.className).toContain('md:start-4');
  });

  it('prefills EmailNotificationsCard digest input from baseCv.email and allows editing', async () => {
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(buildTwoLoopState('arjun.mehta@example.sg')));
    render(
      <AutopilotProvider>
        <EmailNotificationsCard />
      </AutopilotProvider>,
    );
    const input = screen.getByLabelText(/Inbox Email for Test Digest/i) as HTMLInputElement;
    await waitFor(() => {
      expect(input.value).toBe('arjun.mehta@example.sg');
    });
    fireEvent.change(input, { target: { value: 'alt@example.sg' } });
    expect(input.value).toBe('alt@example.sg');
  });
});
