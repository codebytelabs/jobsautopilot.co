// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BaseCvProfile, PortalJob } from '@ja/core/types';
import { AtsXrayModal } from '../src/components/cv-studio/ats-xray-modal';
import { SkillBridgeBar } from '../src/components/workspace-studio/skill-bridge-bar';
import { AutopilotProvider, useAutopilot } from '../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';

const STORAGE_KEY = 'ja_autopilot_v2_state';

const CLEAN_BASE_CV: BaseCvProfile = {
  ...INITIAL_AUTOPILOT_STATE.baseCv,
  skills: ['TypeScript', 'PostgreSQL'],
  experiences: INITIAL_AUTOPILOT_STATE.baseCv.experiences.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map((b) => b.replace(/Kafka/gi, 'queues')),
  })),
};

const KAFKA_JOB: PortalJob = {
  ...INITIAL_AUTOPILOT_STATE.jobs[0]!,
  requiredSkills: ['TypeScript', 'Kafka'],
  description: 'Build distributed services with TypeScript and Kafka.',
};

function stubFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, persistence: 'demo' }),
    })),
  );
}

function SkillBridgeHarness({ onCardClick }: { onCardClick?: () => void }): React.ReactElement {
  const { state } = useAutopilot();
  return (
    <div>
      <div data-testid="skills-list">{state.baseCv.skills.join(',')}</div>
      <div role="presentation" onClick={onCardClick}>
        <SkillBridgeBar baseCv={state.baseCv} job={KAFKA_JOB} />
      </div>
    </div>
  );
}

function renderBridge(onCardClick?: () => void): ReturnType<typeof render> {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...INITIAL_AUTOPILOT_STATE, baseCv: CLEAN_BASE_CV, jobs: [KAFKA_JOB] }),
  );
  return render(
    <AutopilotProvider>
      <SkillBridgeHarness onCardClick={onCardClick} />
    </AutopilotProvider>,
  );
}

describe('UAT Fix #6: Real Skill Attestation Gate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens attestation dialog from SkillBridgeBar without instant-adding Kafka and stops propagation', async () => {
    const onCardClick = vi.fn();
    renderBridge(onCardClick);

    const addBtn = await screen.findByRole('button', { name: /I have Kafka — Add to CV/i });
    fireEvent.click(addBtn);

    const dialog = await screen.findByRole('dialog', {
      name: /Confirm real experience with "Kafka"/i,
    });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText(/Attestation Required · Never Auto-Fabricated/i)).toBeInTheDocument();
    expect(screen.getByTestId('skills-list').textContent).not.toContain('Kafka');
    expect(onCardClick).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('skills-list').textContent).not.toContain('Kafka');
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('closes SkillBridgeBar attestation dialog on Escape and backdrop click without changing baseCv.skills', async () => {
    const onCardClick = vi.fn();
    renderBridge(onCardClick);

    fireEvent.click(await screen.findByRole('button', { name: /I have Kafka — Add to CV/i }));
    await screen.findByRole('dialog', { name: /Confirm real experience with "Kafka"/i });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('skills-list').textContent).not.toContain('Kafka');

    fireEvent.click(screen.getByRole('button', { name: /I have Kafka — Add to CV/i }));
    const dialog = await screen.findByRole('dialog', { name: /Confirm real experience with "Kafka"/i });
    fireEvent.click(dialog.parentElement!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('skills-list').textContent).not.toContain('Kafka');
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('keeps Confirm & Add to Base CV disabled until context (>= 6 trimmed chars) and checkbox are both completed', async () => {
    renderBridge();

    fireEvent.click(await screen.findByRole('button', { name: /I have Kafka — Add to CV/i }));
    const dialog = await screen.findByRole('dialog', { name: /Confirm real experience with "Kafka"/i });
    const confirmBtn = within(dialog).getByRole('button', { name: /Confirm & Add to Base CV/i });
    const input = within(dialog).getByRole('textbox');
    const checkbox = within(dialog).getByRole('checkbox');

    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: '  abc  ' } });
    fireEvent.click(checkbox);
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: 'Operated Kafka clusters at Acme Corp (2023)' } });
    fireEvent.click(checkbox);
    expect(confirmBtn).toBeDisabled();

    fireEvent.click(checkbox);
    expect(confirmBtn).toBeEnabled();

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByTestId('skills-list').textContent).toContain('Kafka');
    });
  });

  it('enforces the same attestation gate for "+ I have this skill" and preserves Weave gate in AtsXrayModal', async () => {
    const onClose = vi.fn();
    const onConfirmSkill = vi.fn();
    const onWeaveBullet = vi.fn();
    render(
      <AtsXrayModal
        open
        onClose={onClose}
        score={45}
        estimatedPages={1}
        maxPages={2}
        archetypeLabel="Backend"
        checks={[]}
        matchedKeywords={['TypeScript']}
        missingKeywords={['Kafka']}
        onConfirmSkill={onConfirmSkill}
        jobDescription="Build distributed pipelines with Kafka and TypeScript."
        experiences={CLEAN_BASE_CV.experiences}
        onWeaveBullet={onWeaveBullet}
      />,
    );

    const xrayDialog = screen.getByRole('dialog', { name: /ATS Parse X-Ray/i });
    fireEvent.click(within(xrayDialog).getByRole('button', { name: /I have this skill/i }));

    const attestDialog = await screen.findByRole('dialog', {
      name: /Confirm real experience with "Kafka"/i,
    });
    expect(attestDialog).toHaveAttribute('aria-modal', 'true');
    expect(onConfirmSkill).not.toHaveBeenCalled();

    // Escape closes only the attestation dialog, not AtsXrayModal underneath
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Confirm real experience/i })).toBeNull();
    expect(screen.getByRole('dialog', { name: /ATS Parse X-Ray/i })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(onConfirmSkill).not.toHaveBeenCalled();

    // Reopen and cancel
    fireEvent.click(within(xrayDialog).getByRole('button', { name: /I have this skill/i }));
    const reopened = await screen.findByRole('dialog', { name: /Confirm real experience with "Kafka"/i });
    fireEvent.click(within(reopened).getByRole('button', { name: /^Cancel$/i }));
    expect(onConfirmSkill).not.toHaveBeenCalled();

    // Reopen and complete attestation
    fireEvent.click(within(xrayDialog).getByRole('button', { name: /I have this skill/i }));
    const finalDialog = await screen.findByRole('dialog', { name: /Confirm real experience with "Kafka"/i });
    const confirmBtn = within(finalDialog).getByRole('button', { name: /Confirm & Add to Base CV/i });
    expect(confirmBtn).toBeDisabled();
    fireEvent.change(within(finalDialog).getByRole('textbox'), {
      target: { value: 'Built Kafka consumers at Acme (2023)' },
    });
    expect(confirmBtn).toBeDisabled();
    fireEvent.click(within(finalDialog).getByRole('checkbox'));
    expect(confirmBtn).toBeEnabled();
    fireEvent.click(confirmBtn);

    expect(onConfirmSkill).toHaveBeenCalledTimes(1);
    expect(onConfirmSkill).toHaveBeenCalledWith('Kafka');

    // Verify Weave into Role still requires non-empty context before enabling apply
    fireEvent.click(within(xrayDialog).getByRole('button', { name: /Weave into Role/i }));
    const weaveBtn = within(xrayDialog).getByRole('button', { name: /Confirm Real Experience & Add Fact/i });
    expect(weaveBtn).toBeDisabled();
    fireEvent.change(within(xrayDialog).getByLabelText(/Have you actually used/i), {
      target: { value: 'Led Kafka migration at Acme' },
    });
    expect(weaveBtn).toBeEnabled();
  });
});
