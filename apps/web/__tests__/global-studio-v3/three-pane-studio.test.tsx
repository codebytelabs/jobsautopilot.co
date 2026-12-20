// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { restitchCvForJob } from '@ja/core/tailoring';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import {
  applyStudioOverrides, buildCompilerBundle, computeV2RestitchBundle, extractKeywordCoverage, resolveStudioJob,
} from '../../src/components/cv-studio/studio-derived';
import { ThreePaneStudio } from '../../src/components/workspace-studio/three-pane-studio';
import { AutopilotProvider } from '../../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';

const STORAGE_KEY = 'ja_autopilot_v2_state';

vi.mock('next/navigation', () => ({
  useSearchParams: (): URLSearchParams => new URLSearchParams(),
}));

function stubWorkspaceFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, persistence: 'demo' }),
    })),
  );
}

function seedSingleActiveProfile(): void {
  const loops = INITIAL_AUTOPILOT_STATE.loops.slice(0, 1).map((loop) => ({
    ...loop,
    isActive: true,
  }));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, loops }));
}

function renderStudio(): ReturnType<typeof render> {
  return render(
    <AutopilotProvider>
      <ThreePaneStudio />
    </AutopilotProvider>,
  );
}

function readHeadline(): string {
  const sheet = screen.getByLabelText(/Live CV sheet —/i);
  const headline = sheet.querySelector('.text-zinc-600')?.textContent?.trim() ?? '';
  return headline;
}

function firstSuggestedPreviewButton(): HTMLElement {
  const section = screen.getByRole('heading', { name: /Suggested Adjacent Profiles/i }).parentElement!;
  const previews = within(section).getAllByRole('button').filter((btn) => !/\+ Add/.test(btn.textContent ?? ''));
  const button = previews[0];
  if (!button) throw new Error('expected a suggested profile preview button');
  return button;
}

describe('three-pane studio (GS-14)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubWorkspaceFetch();
    seedSingleActiveProfile();
  });

  it('shows adjacent suggestions, updates feed/CV on profile change, and refreshes cover on job pick', async () => {
    renderStudio();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Suggested Adjacent Profiles/i })).toBeInTheDocument();
    });

    const suggestionButtons = within(
      screen.getByRole('heading', { name: /Suggested Adjacent Profiles/i }).parentElement!,
    ).getAllByRole('button');
    expect(suggestionButtons.length).toBeGreaterThanOrEqual(3);

    const backendHeadline = readHeadline();
    expect(screen.getByText(/Ranked for Senior Backend Engineer/i)).toBeInTheDocument();

    const suggestedPreview = firstSuggestedPreviewButton();
    const suggestedName =
      suggestedPreview.querySelector('.text-sm.font-medium')?.textContent?.trim() ?? 'Suggested profile';
    fireEvent.click(suggestedPreview);
    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Ranked for ${suggestedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))).toBeInTheDocument();
    });
    const aiHeadline = readHeadline();
    expect(aiHeadline).not.toEqual(backendHeadline);

    const jobsHeader = screen.getByRole('heading', { name: /Ranked for/i });
    const jobList = jobsHeader.closest('section')!;
    const firstJob = within(jobList).getAllByRole('article')[0]!;
    const companyName =
      within(firstJob)
        .getAllByText(/·/)
        .map((node) => node.textContent?.split('·')[0]?.trim() ?? '')[0] ?? 'employer';
    fireEvent.click(within(firstJob).getAllByRole('button')[0]!);
    const sheetLabel = screen.getByLabelText(/Live CV sheet —/i).getAttribute('aria-label') ?? '';
    fireEvent.click(screen.getByRole('tab', { name: /Cover Letter & DM/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^Cover Letter$/i })).toBeInTheDocument();
      expect(screen.getByText(new RegExp(`Hello ${companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))).toBeInTheDocument();
    });
    expect(sheetLabel.length).toBeGreaterThan(0);

    const secondJob = within(jobList).getAllByRole('article')[1]!;
    const secondCompany =
      within(secondJob)
        .getAllByText(/·/)
        .map((node) => node.textContent?.split('·')[0]?.trim() ?? '')[0] ?? 'employer';
    fireEvent.click(within(secondJob).getAllByRole('button')[0]!);
    fireEvent.click(screen.getByRole('tab', { name: /Cover Letter & DM/i }));
    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Hello ${secondCompany.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))).toBeInTheDocument();
    });
  });

  it('passes vitest-axe in LTR and RTL layouts', async () => {
    const ltrView = renderStudio();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Studio' })).toBeInTheDocument());
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <AutopilotProvider>
          <ThreePaneStudio />
        </AutopilotProvider>
      </div>,
    );
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Studio' })).toBeInTheDocument());
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });

  it('collapses location filter into a popover and groups secondary exports under Export menu', async () => {
    renderStudio();
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Paste job URL (Greenhouse, Ashby)…')).toBeInTheDocument();
    });

    expect(screen.queryByPlaceholderText(/Search any of 249 countries/i)).not.toBeInTheDocument();
    const locationToggle = screen.getByRole('button', { name: /^Location$/i });
    fireEvent.click(locationToggle);
    expect(screen.getByPlaceholderText(/Search any of 249 countries/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Done$/i }));
    expect(screen.queryByPlaceholderText(/Search any of 249 countries/i)).not.toBeInTheDocument();

    expect(screen.getByLabelText(/^Format$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Style$/i)).toBeInTheDocument();
    expect(screen.getByText(/^(?:Page \d+ of \d+|\d+ pages \(\d+ pg target\)) · (LETTER|A4)$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download \.PDF/i })).toBeInTheDocument();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Export$/i }));
    const menu = screen.getByRole('menu', { name: /Additional export formats/i });
    expect(within(menu).getByRole('menuitem', { name: /Download \.DOCX/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Print View/i })).toBeInTheDocument();
    // LR-04/LR-05: LaTeX & YAML source exports are disabled in default guided_pilot mode.
    expect(within(menu).queryByRole('menuitem', { name: /LaTeX \(\.tex\)/i })).not.toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Download \.MD/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Guided Apply/i })).toBeInTheDocument();
  });

  it('keeps Studio ATS score identical to restitchCvForJob even when bullets are edited or trimmed', () => {
    const baseCv = {
      ...INITIAL_AUTOPILOT_STATE.baseCv,
      skills: ['Python', 'PostgreSQL'],
      experiences: INITIAL_AUTOPILOT_STATE.baseCv.experiences.map((exp, idx) =>
        idx === 0 ? { ...exp, bullets: ['Built Kafka and Spark telemetry.', ...exp.bullets] } : exp,
      ),
    };
    const loop = INITIAL_AUTOPILOT_STATE.loops[0]!;
    const job = {
      ...INITIAL_AUTOPILOT_STATE.jobs[0]!,
      requiredSkills: ['Python', 'PostgreSQL', 'Kafka', 'Spark', 'Rust'],
    };
    const vault = DEFAULT_ANSWER_VAULT;
    const expected = restitchCvForJob(baseCv, loop, job, { vault }).atsCompatibilityScore;
    const { baseline, overlay } = computeV2RestitchBundle(baseCv, loop, job, '1_page_compact', vault);
    const { exportBaseCv, effectivePacket } = applyStudioOverrides(
      baseCv,
      baseline,
      {
        bulletOverrides: { [`${baseCv.experiences[0]!.id}-b0`]: 'Added Rust and Kafka pipeline details.' },
        hiddenBulletIds: new Set([`${baseCv.experiences[0]!.id}-b1`]),
        aiPacket: { ...baseline, reorderedSkills: [...baseline.reorderedSkills, 'Rust'], atsCompatibilityScore: 99 },
      },
      overlay,
    );
    const { matchedKeywords, missingKeywords } = extractKeywordCoverage(baseCv, effectivePacket, job);
    const compiled = buildCompilerBundle(
      exportBaseCv, loop, effectivePacket, job, 'auto', 'classic_engineering', vault, '1_page_compact',
      { matchedKeywords, missingKeywords }, baseCv,
    );
    expect(matchedKeywords).toEqual(['Python', 'PostgreSQL']);
    expect(missingKeywords).toEqual(['Kafka', 'Spark', 'Rust']);
    expect(baseline.atsCompatibilityScore).toBe(expected);
    expect(compiled.atsReport.score).toBe(expected);
  });

  it('never flashes ATS 100/100 on reload with real jobs or empty jobs fallback', async () => {
    const loop = { ...INITIAL_AUTOPILOT_STATE.loops[0]!, isActive: true, highlightedSkills: INITIAL_AUTOPILOT_STATE.baseCv.skills.slice(0, 6) };
    const fallbackJob = resolveStudioJob([], loop, null);
    expect(fallbackJob.requiredSkills).toEqual([]);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, loops: [loop], jobs: [] }));
    const emptyView = renderStudio();
    await waitFor(() => expect(screen.getByRole('button', { name: /Format check \d+\/100/i })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: /ATS 100\/100/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Format check 100\/100/i })).not.toBeInTheDocument();
    emptyView.unmount();

    const realJob = { ...INITIAL_AUTOPILOT_STATE.jobs[0]!, requiredSkills: ['Python', 'UnmatchedSkillA', 'UnmatchedSkillB'] };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, loops: [loop], jobs: [realJob] }));
    renderStudio();
    await waitFor(() => expect(screen.getByRole('button', { name: /ATS \d+\/100/i })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: /ATS 100\/100/i })).not.toBeInTheDocument();
  });
});