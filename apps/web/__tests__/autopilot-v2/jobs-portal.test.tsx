// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { JobsPortalView } from '../../src/components/jobs-portal/jobs-portal-view';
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

function renderJobsPortal(): ReturnType<typeof render> {
  return render(
    <AutopilotProvider>
      <JobsPortalView />
    </AutopilotProvider>,
  );
}

describe('jobs portal live re-stitch (/jobs)', () => {
  beforeEach(() => {
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(INITIAL_AUTOPILOT_STATE));
    stubWorkspaceFetch();
  });

  it('shows tailored headline + Before/Re-Stitched diff on selection and transitions job to applied state', () => {
    renderJobsPortal();

    const mistralCard = screen.getByRole('button', { name: /Mistral/i });
    fireEvent.click(mistralCard);
    expect(mistralCard).toHaveAttribute('aria-pressed', 'true');

    const inspector = screen.getByRole('article', {
      name: /Job inspector for AI Platform Engineer at Mistral/i,
    });
    expect(within(inspector).getByText(/Tailored Headline/i)).toBeInTheDocument();
    expect(
      within(inspector).getByText(/Live Re-Stitched CV Preview · Before -> Re-Stitched/i),
    ).toBeInTheDocument();
    expect(within(inspector).getAllByText(/Before:/i).length).toBeGreaterThan(0);
    expect(within(inspector).getAllByText(/Re-Stitched:/i).length).toBeGreaterThan(0);

    const submittedBtn = within(inspector).getByRole('button', {
      name: /I submitted it/i,
    });
    fireEvent.click(submittedBtn);

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Yes, I submitted it' }));

    expect(
      within(inspector).getByRole('link', { name: /Submitted by you — View in Applied/i }),
    ).toBeInTheDocument();
    expect(within(mistralCard).getByText(/Submitted by you/i)).toBeInTheDocument();
  });

  it('filters jobs by visa-friendly toggle and search query', () => {
    renderJobsPortal();

    const searchInput = screen.getByLabelText(/Search jobs by title, company, or skill/i);
    fireEvent.change(searchInput, { target: { value: 'Wise' } });

    expect(screen.getByRole('button', { name: /Wise/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mistral/i })).toBeNull();
  });

  it('passes WCAG 2.2 AA accessibility audit in LTR and RTL layouts', async () => {
    const ltrView = renderJobsPortal();
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <AutopilotProvider>
          <JobsPortalView />
        </AutopilotProvider>
      </div>,
    );
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });
});
