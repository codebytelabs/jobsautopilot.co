// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { AppliedView } from '../../src/components/applied/applied-view';
import { AutopilotProvider } from '../../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';

function stubWorkspaceFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, persistence: 'demo' }),
    })),
  );
}

function renderAppliedView(): ReturnType<typeof render> {
  return render(
    <AutopilotProvider>
      <AppliedView />
    </AutopilotProvider>,
  );
}

describe('applied transparency drawer (/applications)', () => {
  beforeEach(() => {
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(INITIAL_AUTOPILOT_STATE));
    stubWorkspaceFetch();
  });

  it('opens drawer tabs (CV Sent, Screening Q&A Sent, Interview Prep) and closes on Escape', () => {
    renderAppliedView();

    const linearBtn = screen.getByRole('button', { name: /Linear/i });
    fireEvent.click(linearBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/100% Grounded in Base CV Fact/i)).toBeInTheDocument();

    const cvTab = within(dialog).getByRole('tab', { name: 'CV Sent' });
    const qaTab = within(dialog).getByRole('tab', { name: 'Screening Q&A Sent' });
    const prepTab = within(dialog).getByRole('tab', { name: 'Interview Prep' });

    expect(cvTab).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(qaTab);
    expect(qaTab).toHaveAttribute('aria-selected', 'true');
    expect(within(dialog).getAllByText(/Packet prepared|Needs Review/i).length).toBeGreaterThan(0);

    fireEvent.click(prepTab);
    expect(prepTab).toHaveAttribute('aria-selected', 'true');
    expect(within(dialog).getByText(/Tailored Talking Points/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('switches cleanly between Pipeline Board and Table views', () => {
    renderAppliedView();

    fireEvent.click(screen.getByRole('button', { name: /^Table$/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Pipeline Board/i }));
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('region', { name: 'Submitted' })).toBeInTheDocument();
  });

  it('passes WCAG 2.2 AA accessibility audit with drawer open in LTR and RTL', async () => {
    const ltrView = renderAppliedView();
    fireEvent.click(screen.getByRole('button', { name: /Stripe/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <AutopilotProvider>
          <AppliedView />
        </AutopilotProvider>
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Stripe/i }));
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });
});
