// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreePaneStudio } from '../../src/components/workspace-studio/three-pane-studio';
import { AutopilotProvider } from '../../src/lib/autopilot/autopilot-provider';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';

const STORAGE_KEY = 'ja_autopilot_v2_state';

vi.mock('next/navigation', () => ({
  useSearchParams: (): URLSearchParams => new URLSearchParams(),
}));

describe('Studio Legacy Hydration & Contact Header Sync (v6)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, persistence: 'demo' }) })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hydrates missing answerVault and sample contact fields from legacy localStorage and live-updates PaperCvSheet', async () => {
    const { email: _e, phone: _p, linkedinUrl: _l, githubUrl: _g, ...legacyCv } = INITIAL_AUTOPILOT_STATE.baseCv;
    const legacyState = { ...INITIAL_AUTOPILOT_STATE, baseCv: legacyCv, answerVault: undefined };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyState));

    render(<AutopilotProvider><ThreePaneStudio /></AutopilotProvider>);

    expect(screen.getByRole('heading', { name: 'Studio' })).toBeInTheDocument();
    await waitFor(() => {
      const sheet = screen.getByLabelText(/Live CV sheet —/i);
      expect(sheet.textContent).toContain('alex.rivera@example.invalid');
      expect(sheet.textContent).toContain('+1 (415) 555-0194');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Answer Vault' }));
    const emailInput = (await screen.findByLabelText('CV Header Email')) as HTMLInputElement;
    const phoneInput = screen.getByLabelText('CV Header Phone') as HTMLInputElement;
    expect(emailInput.value).toBe('alex.rivera@example.invalid');
    expect(phoneInput.value).toBe('+1 (415) 555-0194');
    expect(screen.queryByText(/Answer vault is not ready yet/i)).not.toBeInTheDocument();

    fireEvent.change(emailInput, { target: { value: 'alex.v6@jobsautopilot.dev' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Live CV Sheet' }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Live CV sheet —/i).textContent).toContain('alex.v6@jobsautopilot.dev');
    });
  });
});
