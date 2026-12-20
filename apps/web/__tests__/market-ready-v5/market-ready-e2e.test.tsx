// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as exportPdfPost } from '../../src/app/api/public/export-pdf/route';
import { POST as tailorPost } from '../../src/app/api/public/tailor/route';
import { InterviewPrepStudio } from '../../src/components/career/interview-prep-studio';
import { ReferralOutreachStudio } from '../../src/components/career/referral-outreach-studio';
import { PricingSection } from '../../src/components/marketing/pricing-section';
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

function seedStudioState(withMissingSkill = false): void {
  const jobs = withMissingSkill
    ? INITIAL_AUTOPILOT_STATE.jobs.map((job, idx) =>
        idx === 0 ? { ...job, requiredSkills: [...job.requiredSkills, 'Rust'] } : job,
      )
    : INITIAL_AUTOPILOT_STATE.jobs;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, jobs }));
}

function renderWithProvider(ui: React.ReactElement): ReturnType<typeof render> {
  return render(<AutopilotProvider>{ui}</AutopilotProvider>);
}

describe('Market-Readiness v5 End-to-End Release Gate (MR-12)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubWorkspaceFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns real %PDF- bytes from POST /api/public/export-pdf', async () => {
    const req = new Request('http://localhost/api/public/export-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        application: INITIAL_AUTOPILOT_STATE.applications[0],
        baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
        countryPack: 'us',
        theme: 'classic_engineering',
      }),
    });
    const res = await exportPdfPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    expect(bytes.byteLength).toBeGreaterThan(500);
  });

  it('returns deterministic_verified Fact-Locked tailoring from POST /api/public/tailor', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    vi.stubEnv('OPENROUTER_API_KEY', '');
    const req = new Request('http://localhost/api/public/tailor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
        loop: INITIAL_AUTOPILOT_STATE.loops[0],
        job: INITIAL_AUTOPILOT_STATE.jobs[0],
      }),
    });
    const res = await tailorPost(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      mode: string;
      revertedCount: number;
      packet: { bulletDiffs: unknown[] };
    };
    expect(json.ok).toBe(true);
    expect(json.mode).toBe('deterministic_verified');
    expect(json.revertedCount).toBe(0);
    expect(json.packet.bulletDiffs.length).toBeGreaterThan(0);
  });

  it('supports inline Fact-Lock Amber warning, Diff toggle, and ATS X-Ray skill confirmation without sample banner', async () => {
    seedStudioState(true);
    renderWithProvider(<ThreePaneStudio />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Live CV sheet —/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('region', { name: /Sample profile notice/i })).toBeNull();

    const cvSheet = screen.getByLabelText(/Live CV sheet —/i);
    const bulletButtons = within(cvSheet)
      .getAllByRole('listitem')
      .flatMap((li) => within(li).queryAllByRole('button'))
      .filter((btn) => /Architected|Scaled|Kafka|PostgreSQL/i.test(btn.textContent ?? ''));
    expect(bulletButtons.length).toBeGreaterThan(0);
    fireEvent.click(bulletButtons[0]!);

    const editor = await screen.findByLabelText(/Edit bullet/i);
    fireEvent.change(editor, {
      target: { value: 'Rewrote settlement service in Rust delivering +300% throughput.' },
    });
    fireEvent.keyDown(editor, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText(/New fact not in Base CV/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Diff & Provenance/i }));
    await waitFor(() => {
      expect(screen.getByText(/Fact-Locked Provenance/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /ATS Parse/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/ATS Parse X-Ray/i)).toBeInTheDocument();
    expect(within(dialog).getByText('Rust')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /I have this skill/i }));
    const attestDialog = await screen.findByRole('dialog', {
      name: /Confirm real experience with "Rust"/i,
    });
    fireEvent.change(within(attestDialog).getByRole('textbox'), {
      target: { value: 'Built Rust settlement service at Acme Corp (2024)' },
    });
    fireEvent.click(within(attestDialog).getByRole('checkbox'));
    fireEvent.click(within(attestDialog).getByRole('button', { name: /Confirm & Add to Base CV/i }));
    await waitFor(() => {
      expect(
        within(dialog).getByText(/All listed job keywords are already verified in your Base CV/i),
      ).toBeInTheDocument();
    });
  });

  it('renders InterviewPrepStudio grounded STAR cards and 2-minute practice timer', async () => {
    seedStudioState();
    const appId = INITIAL_AUTOPILOT_STATE.applications[0]!.id;
    renderWithProvider(<InterviewPrepStudio appId={appId} />);

    await waitFor(() => {
      expect(screen.getByText(/Fact-Locked STAR Studio/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/2-Minute STAR Practice Timer/i)).toBeInTheDocument();
    expect(screen.getByText('02:00')).toBeInTheDocument();
    expect(screen.getAllByText(/Verified Base CV Fact/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Start$/i }));
    expect(screen.getByRole('button', { name: /^Pause$/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/i }));
    expect(screen.getByText('02:00')).toBeInTheDocument();
  });

  it('renders ReferralOutreachStudio company selector and grounded templates via AutopilotProvider', async () => {
    seedStudioState();
    renderWithProvider(<ReferralOutreachStudio />);

    const select = await screen.findByLabelText(/Active Company and Role/i);
    const options = within(select).getAllByRole('option');
    expect(options.length).toBeGreaterThan(1);
    const secondValue = (options[1] as HTMLOptionElement).value;
    const secondCompany = secondValue.split('::')[0]!;
    fireEvent.change(select, { target: { value: secondValue } });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: new RegExp(`Outreach Tracker — ${secondCompany}`, 'i') }),
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/1-Click Copy/i)).toHaveLength(3);
    expect(screen.getByText(/Pre-application outreach/i)).toBeInTheDocument();
    expect(screen.queryByText(/I applied for /i)).not.toBeInTheDocument();
  });

  it('renders 4-tier PricingSection ($0, $12, $39, $79 / $29) with honest Guided Apply Kit copy', () => {
    render(<PricingSection />);
    expect(screen.getByText('$0')).toBeInTheDocument();
    expect(screen.getByText('$12')).toBeInTheDocument();
    expect(screen.getByText('$39')).toBeInTheDocument();
    expect(screen.getByText('$79')).toBeInTheDocument();
    expect(screen.getByText(/\$29 \/ month/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Guided Apply Kit/i).length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText(/Quick-Fill/i)).not.toBeInTheDocument();
  });
});
