// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CoverOutreachPanel } from '../src/components/cv-studio/cover-outreach-panel';
import { LiveCvStudioPane } from '../src/components/cv-studio/live-cv-studio-pane';
import { AutopilotProvider } from '../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';

const STORAGE_KEY = 'ja_autopilot_v2_state';

function stubFetch(): void {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, persistence: 'demo' }) })));
}

describe('V11-01 CV Studio UI Fidelity', () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubFetch();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_AUTOPILOT_STATE));
  });

  it('deduplicates CoverOutreachPanel contact line and renders crisp Free pill badges', () => {
    render(
      <CoverOutreachPanel
        company="Apex Clearing"
        candidateName="Jordan Vance"
        location="Singapore | +65-9000-1122 | jordan.vance@example.com"
        phone="+65-9000-1122"
        email="JORDAN.VANCE@EXAMPLE.COM"
        linkedinUrl="https://linkedin.com/in/jordan-vance"
        draft={{
          subjectLine: 'Principal DBA Application',
          coverLetterBody: 'Dear Hiring Team,\n\nExcited to apply.',
          recruiterColdNote: 'Hi there, applying for the Principal DBA role.',
        }}
      />,
    );

    const preview = screen.getByLabelText('Matched typography cover letter preview');
    const contactText = preview.querySelector('header p')?.textContent ?? '';
    expect(contactText).toBe('Singapore | +65-9000-1122 | JORDAN.VANCE@EXAMPLE.COM | https://linkedin.com/in/jordan-vance');
    expect(contactText.match(/\+65-9000-1122/g)?.length).toBe(1);
    expect(contactText.toLowerCase().match(/jordan\.vance@example\.com/g)?.length).toBe(1);
    expect(screen.getByRole('button', { name: /Print Free/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy Text Free/i })).toBeInTheDocument();
    expect(screen.getAllByText('Free').length).toBeGreaterThanOrEqual(3);
  });

  it('keeps Studio tabs on a single non-wrapping strip, truncates Format select, and opens Diff & Provenance from any tab', () => {
    const loop = INITIAL_AUTOPILOT_STATE.loops[0]!;
    const job = INITIAL_AUTOPILOT_STATE.jobs[0]!;
    render(
      <AutopilotProvider>
        <LiveCvStudioPane activeLoop={loop} selectedJob={job} />
      </AutopilotProvider>,
    );

    const tablist = screen.getByRole('tablist', { name: 'CV studio views' });
    expect(tablist.className).toContain('flex-nowrap');
    expect(tablist.parentElement?.className).toContain('flex-nowrap');
    expect(tablist.parentElement?.className).toContain('overflow-x-auto');

    const formatSelect = screen.getByLabelText('Format');
    expect(formatSelect.className).toContain('pr-7');
    expect(formatSelect.className).toContain('truncate');
    expect(formatSelect.className).toContain('max-w-[240px]');

    fireEvent.click(screen.getByRole('button', { name: /^Export$/i }));
    const menu = screen.getByRole('menu', { name: 'Additional export formats' });
    expect(within(menu).getAllByText('Free').length).toBeGreaterThanOrEqual(2);

    const diffBtn = screen.getByRole('button', { name: /Diff & Provenance/i });
    for (const tabName of ['Cover Letter & DM', 'Parsed Facts', 'Edit Sections', 'Answer Vault']) {
      fireEvent.click(screen.getByRole('tab', { name: tabName }));
      fireEvent.click(diffBtn);
      expect(screen.getByText(/Fact-Locked Provenance/i)).toBeInTheDocument();
    }
  });
});
