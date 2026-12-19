// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import AdminLayout from '../src/app/(admin)/layout';
import { GuidedApplyDrawer } from '../src/components/applied/guided-apply-drawer';
import { NewLoopModal } from '../src/components/shell/new-loop-modal';
import { AutopilotProvider } from '../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';

describe('V13 GuidedApplyDrawer viewport safety & core CTAs', () => {
  const app = INITIAL_AUTOPILOT_STATE.applications[0]!;
  const job = INITIAL_AUTOPILOT_STATE.jobs.find((j) => j.id === app.jobId) ?? INITIAL_AUTOPILOT_STATE.jobs[0]!;
  const loop = INITIAL_AUTOPILOT_STATE.loops[0]!;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders max-h-dvh, overflow-y-auto, z-50, and all 3 core CTAs unclipped', async () => {
    const { container } = render(
      <GuidedApplyDrawer
        open
        onClose={vi.fn()}
        application={app}
        baseCv={INITIAL_AUTOPILOT_STATE.baseCv}
        vault={INITIAL_AUTOPILOT_STATE.answerVault}
        loop={loop}
        job={job}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('max-h-dvh');
    expect(dialog.className).toContain('overflow-y-auto');
    expect(dialog.className).toContain('z-50');
    expect(screen.getByRole('button', { name: /Copy Vault & Open Role/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /Download Tailored PDF/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /I Submitted — Log to Applied/i })).toBeVisible();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('V13 NewLoopModal non-clipping viewport layout', () => {
  beforeEach(() => {
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(INITIAL_AUTOPILOT_STATE));
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses scrollable top-aligned overlay and keeps Name & Role Titles visible', () => {
    const onClose = vi.fn();
    render(
      <AutopilotProvider>
        <NewLoopModal open onClose={onClose} />
      </AutopilotProvider>,
    );

    const dialog = screen.getByRole('dialog', { name: /Create New Role Loop/i });
    const overlay = dialog.parentElement;
    expect(overlay?.className).toContain('items-start');
    expect(overlay?.className).toContain('overflow-y-auto');
    expect(overlay?.className).toContain('py-8');
    expect(dialog.className).toContain('my-auto');
    expect(dialog.className).toContain('max-h-[calc(100dvh-4rem)]');
    expect(dialog.className).toContain('overflow-y-auto');

    expect(screen.getByLabelText(/^Name$/i)).toBeVisible();
    expect(screen.getByLabelText(/Role Titles/i)).toBeVisible();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Dismiss modal/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('V13 AdminLayout operator access gate', () => {
  const prevRole = process.env.JA_DEV_PLATFORM_ROLE;

  afterEach(() => {
    if (prevRole === undefined) delete process.env.JA_DEV_PLATFORM_ROLE;
    else process.env.JA_DEV_PLATFORM_ROLE = prevRole;
  });

  it('shows helpful gate card with /investors and /studio links and hides children when unauthorized', async () => {
    delete process.env.JA_DEV_PLATFORM_ROLE;
    const { container } = render(
      <AdminLayout>
        <div data-testid="secret-admin-content">Operator Cockpit</div>
      </AdminLayout>,
    );

    expect(screen.queryByTestId('secret-admin-content')).toBeNull();
    expect(screen.getByText(/JA_DEV_PLATFORM_ROLE=platform_admin/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Investor Overview/i })).toHaveAttribute('href', '/investors');
    expect(screen.getByRole('link', { name: /Open CV Studio/i })).toHaveAttribute('href', '/studio');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('renders children when JA_DEV_PLATFORM_ROLE=platform_admin', () => {
    process.env.JA_DEV_PLATFORM_ROLE = 'platform_admin';
    render(
      <AdminLayout>
        <div data-testid="secret-admin-content">Operator Cockpit</div>
      </AdminLayout>,
    );

    expect(screen.getByTestId('secret-admin-content')).toBeVisible();
    expect(screen.queryByText(/Platform operations access required/i)).toBeNull();
  });
});
