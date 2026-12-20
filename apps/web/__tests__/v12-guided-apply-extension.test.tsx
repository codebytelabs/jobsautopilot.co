// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { GuidedApplyDrawer } from '../src/components/applied/guided-apply-drawer';
import { ExtensionStatusPill } from '../src/components/shell/extension-status-pill';
import { INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';

describe('V12-04 Honest HITL GuidedApplyDrawer & Telemetry', () => {
  const app = INITIAL_AUTOPILOT_STATE.applications[0]!;
  const job = INITIAL_AUTOPILOT_STATE.jobs.find((j) => j.id === app.jobId) ?? INITIAL_AUTOPILOT_STATE.jobs[0]!;
  const loop = INITIAL_AUTOPILOT_STATE.loops[0]!;

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })),
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(async () => undefined) },
    });
    vi.stubGlobal('open', vi.fn(() => null));
  });

  afterEach(() => {
    delete process.env['NEXT_PUBLIC_JA_RELEASE_MODE'];
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('emits guided_apply_opened, copies vault & opens employer URL on super-action, and logs human-confirmed submit', async () => {
    const onMarkSubmitted = vi.fn();
    const { container } = render(
      <GuidedApplyDrawer
        open
        onClose={vi.fn()}
        application={app}
        baseCv={INITIAL_AUTOPILOT_STATE.baseCv}
        vault={INITIAL_AUTOPILOT_STATE.answerVault}
        loop={loop}
        job={job}
        onMarkSubmitted={onMarkSubmitted}
      />,
    );

    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/public/telemetry',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ event: 'guided_apply_opened', meta: { atsProvider: app.atsProvider } }),
        }),
      );
    });

    expect(screen.getByText(/Human-Confirmed Guided Apply · You Always Click Submit/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download Tailored PDF/i })).toBeInTheDocument();

    const copyAndOpenBtn = screen.getByRole('button', { name: /Copy Vault & Open Role/i });
    fireEvent.click(copyAndOpenBtn);

    expect(globalThis.open).toHaveBeenCalledWith(job.sourceUrl, '_blank', 'noopener,noreferrer');
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
    const copiedPayload = (navigator.clipboard.writeText as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(copiedPayload).toContain('Work Auth:');

    const submitBtn = screen.getByRole('button', { name: /I Submitted — Log to Applied/i });
    fireEvent.click(submitBtn);
    expect(onMarkSubmitted).not.toHaveBeenCalled();

    const confirmDialog = screen.getByRole('dialog', { name: /Did you submit this application on the employer’s site\?/i });
    fireEvent.click(confirmDialog.querySelectorAll('button')[2]!);
    expect(onMarkSubmitted).toHaveBeenCalledWith(app.jobId);
    expect(screen.getByRole('button', { name: /Submitted by you/i })).toBeInTheDocument();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('disables Copy Vault & Open Role when no valid employer URL exists while keeping Answer Vault copy usable', () => {
    render(
      <GuidedApplyDrawer
        open
        onClose={vi.fn()}
        application={app}
        baseCv={INITIAL_AUTOPILOT_STATE.baseCv}
        vault={INITIAL_AUTOPILOT_STATE.answerVault}
        loop={loop}
        job={{ ...job, sourceUrl: '' }}
      />,
    );

    expect(screen.getByRole('button', { name: /Copy Vault & Open Role/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Copy Answer Vault/i }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
  });
});

describe('V12-04 ExtensionStatusPill honest mode distinction & install guide', () => {
  afterEach(() => {
    delete process.env['NEXT_PUBLIC_JA_RELEASE_MODE'];
    vi.restoreAllMocks();
  });

  it('shows Guided Apply Mode (Human-Confirmed) with zero Quick-Fill claim in pilot mode', async () => {
    const { container } = render(<ExtensionStatusPill />);

    const pill = screen.getByRole('button', { name: /Guided Apply Mode/i });
    fireEvent.click(pill);

    const dialog = screen.getByRole('dialog', { name: /Extension and Guided Apply details/i });
    expect(dialog).toHaveTextContent(/Guided Apply Mode \(Human-Confirmed\)/i);
    expect(dialog).toHaveTextContent(/How Guided Apply works/i);
    expect(dialog).not.toHaveTextContent(/Chrome Quick-Fill Extension/i);
    expect(dialog).not.toHaveTextContent('apps/extension/.output/chrome-mv3');

    const settingsLink = screen.getByRole('link', { name: /Email Digest Setup in Settings/i });
    expect(settingsLink).toHaveAttribute('href', '/settings');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('switches to Companion Connected when JA_EXTENSION_PONG arrives in ashby_opt_in mode', async () => {
    process.env['NEXT_PUBLIC_JA_RELEASE_MODE'] = 'ashby_opt_in';
    const postSpy = vi.spyOn(window, 'postMessage').mockImplementation((msg: unknown) => {
      const data = msg as { type?: string; nonce?: string };
      if (data?.type === 'JA_EXTENSION_PING' && data.nonce) {
        window.dispatchEvent(
          new MessageEvent('message', {
            origin: window.location.origin,
            data: { type: 'JA_EXTENSION_PONG', nonce: data.nonce, version: '0.1.0', supportedAtsCount: 112 },
          }),
        );
      }
    });

    render(<ExtensionStatusPill />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Companion Connected/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Companion Connected/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/Chrome Quick-Fill Extension · v0\.1\.0/i);
    postSpy.mockRestore();
  });
});
