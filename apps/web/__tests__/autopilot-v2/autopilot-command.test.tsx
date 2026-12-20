// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import AppShellLayout from '../../src/app/(app)/layout';
import AutopilotPage from '../../src/app/(app)/autopilot/page';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/autopilot',
  useRouter: (): { push: ReturnType<typeof vi.fn> } => ({ push: vi.fn() }),
}));

const BANNED_JARGON = [
  'Truth Ledger',
  'Build Truth Ledger',
  '8 Country Packs',
  'Human Submit Gate',
  'Fabrication Gate',
] as const;

const EXPECTED_TABS = [
  'Autopilot',
  'Jobs Portal',
  'Applied',
  'My Profiles & CVs',
  'Settings',
] as const;

function readAutoAppliedKpi(): number {
  const kpiSection = screen.getByRole('region', { name: 'Autopilot live telemetry' });
  const labelNode = within(kpiSection).getByText('Confirmed Sends');
  const card = labelNode.closest('div');
  const countText = card?.querySelector('bdi')?.textContent ?? '0';
  return Number.parseInt(countText, 10);
}

function stubWorkspaceFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, persistence: 'demo' }),
    })),
  );
}

describe('autopilot command center (/autopilot)', () => {
  beforeEach(() => {
    const pilotLoops = INITIAL_AUTOPILOT_STATE.loops.slice(0, 2).map((loop, idx) => ({
      ...loop,
      isActive: idx === 0,
    }));
    window.localStorage.setItem(
      'ja_autopilot_v2_state',
      JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, loops: pilotLoops }),
    );
    stubWorkspaceFetch();
  });

  it('renders 5 plain-English tabs and zero banned jargon', () => {
    const { container } = render(
      <AppShellLayout>
        <AutopilotPage />
      </AppShellLayout>,
    );
    const fullText = container.textContent ?? '';
    for (const phrase of BANNED_JARGON) {
      expect(fullText).not.toContain(phrase);
    }

    const sidebar = screen.getByRole('complementary', { name: 'Primary workspace navigation' });
    const nav = within(sidebar).getByRole('navigation');
    for (const label of EXPECTED_TABS) {
      expect(within(nav).getByRole('link', { name: new RegExp(`^${label}`, 'i') })).toBeInTheDocument();
    }
  });

  it('toggles Master Autopilot and prepares packets without incrementing Confirmed Sends when running a cycle', () => {
    render(
      <AppShellLayout>
        <AutopilotPage />
      </AppShellLayout>,
    );

    const toggleButtons = screen.getAllByRole('button', { name: /Autopilot ON/i });
    expect(toggleButtons[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggleButtons[0]!);
    expect(screen.getAllByRole('button', { name: /Autopilot Paused/i })[0]).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    fireEvent.click(screen.getAllByRole('button', { name: /Autopilot Paused/i })[0]!);

    const beforeApplied = readAutoAppliedKpi();
    const feedSection = screen.getByRole('region', { name: 'Live autopilot activity stream' });
    const beforeItems = within(feedSection).getAllByRole('listitem').length;

    const runButton = screen.getAllByRole('button', { name: /Run Autopilot Cycle/i })[0]!;
    fireEvent.click(runButton);

    expect(readAutoAppliedKpi()).toBe(beforeApplied);
    const afterItems = within(feedSection).getAllByRole('listitem').length;
    expect(afterItems).toBeGreaterThan(beforeItems);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(/Cycle complete:/i);
  });

  it('passes WCAG 2.2 AA accessibility audit in LTR and RTL layouts', async () => {
    const ltrView = render(
      <AppShellLayout>
        <AutopilotPage />
      </AppShellLayout>,
    );
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <AppShellLayout>
          <AutopilotPage />
        </AppShellLayout>
      </div>,
    );
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });
});
