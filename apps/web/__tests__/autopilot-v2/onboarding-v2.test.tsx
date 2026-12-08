// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { OnboardingWizard } from '../../src/components/onboarding-v2/onboarding-wizard';
import { AutopilotProvider } from '../../src/lib/autopilot/autopilot-provider';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/onboarding',
  useRouter: (): { push: typeof mockPush } => ({ push: mockPush }),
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

function renderOnboarding(): ReturnType<typeof render> {
  return render(
    <AutopilotProvider>
      <OnboardingWizard />
    </AutopilotProvider>,
  );
}

describe('onboarding v2 wizard (/onboarding)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    stubWorkspaceFetch();
  });

  it('completes all 4 wizard steps and navigates to /autopilot on launch', () => {
    renderOnboarding();

    expect(screen.getByRole('heading', { name: /1\. Upload your Base CV/i })).toBeInTheDocument();
    expect(screen.queryByText(/Alex_Rivera_Principal_2026\.pdf/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Load Sample Senior CV/i }));
    expect(screen.getByText(/Alex_Rivera_Principal_2026\.pdf/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      screen.getByRole('heading', { name: /2\. Pick & Tune Your Role Loops/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      screen.getByRole('heading', { name: /3\. Regions, Work Mode & Comp/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      screen.getByRole('heading', { name: /4\. Hybrid Autopilot Autonomy/i }),
    ).toBeInTheDocument();

    const fullRadio = screen.getByRole('radio', { name: /Full Autopilot/i });
    fireEvent.click(fullRadio);
    expect(fullRadio).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Save & Start My Autopilot/i }));
    expect(mockPush).toHaveBeenCalledWith('/autopilot');
  });

  it('passes WCAG 2.2 AA accessibility audit across steps in LTR and RTL layouts', async () => {
    const ltrView = renderOnboarding();
    expect(await axe(ltrView.container)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(
      <div dir="rtl" lang="ar">
        <AutopilotProvider>
          <OnboardingWizard />
        </AutopilotProvider>
      </div>,
    );
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });
});
