// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import React, { useState, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../src/app/(auth)/login/page';
import SignupPage from '../src/app/(auth)/signup/page';
import { GlobalLocationPicker } from '../src/components/global-inputs/global-location-picker';
import { ONBOARDING_DRAFT_KEY } from '../src/components/onboarding-v2/onboarding-draft';
import { OnboardingWizard } from '../src/components/onboarding-v2/onboarding-wizard';
import { WorkspaceOnboardingPrompt } from '../src/components/shell/workspace-onboarding-prompt';
import { AutopilotProvider, useAutopilot } from '../src/lib/autopilot/autopilot-provider';
import { EMPTY_BASE_CV } from '../src/lib/autopilot/seed-state';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: (): string => '/onboarding',
  useRouter: (): { push: typeof mockPush } => ({ push: mockPush }),
}));

function stubFetch(): void {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, persistence: 'demo' }) })));
}

function StateProbe(): ReactElement {
  const { state } = useAutopilot();
  return <pre data-testid="state-probe">{JSON.stringify({ baseCv: state.baseCv, loops: state.loops, answerVault: state.answerVault })}</pre>;
}

function renderWizardWithProbe(): ReturnType<typeof render> {
  return render(
    <AutopilotProvider>
      <OnboardingWizard />
      <StateProbe />
    </AutopilotProvider>,
  );
}

function fillManualProfile(): void {
  fireEvent.click(screen.getByRole('button', { name: /Quick manual form/i }));
  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Arjun Mehta' } });
  fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'arjun@example.com' } });
  fireEvent.change(screen.getByLabelText(/Current \/ target role/i), { target: { value: 'Senior Infrastructure Engineer' } });
  fireEvent.change(screen.getByLabelText(/^Location$/i), { target: { value: 'Singapore' } });
  fireEvent.change(screen.getByLabelText(/Top skills/i), { target: { value: 'Go, Kubernetes, PostgreSQL, Terraform' } });
  fireEvent.change(screen.getByLabelText(/Key achievement bullet/i), { target: { value: 'Cut multi-region failover time from 18m to 2m.' } });
}

describe('V15-02 onboarding validation, persistence, and synthesis', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    stubFetch();
  });

  it('blocks Continue on Step 1 when name or email is empty and shows inline alerts', () => {
    renderWizardWithProbe();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /1\. Upload your Base CV/i })).toBeInTheDocument();
    expect(screen.getByText(/Full name is required to continue/i)).toHaveAttribute('role', 'alert');
    expect(screen.getByText(/Enter a valid email address to continue/i)).toHaveAttribute('role', 'alert');

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Arjun Mehta' } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /1\. Upload your Base CV/i })).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email address to continue/i)).toBeInTheDocument();
  });

  it('shows Applied ✓ confirmation and persists draft across reload', () => {
    const first = renderWizardWithProbe();
    fillManualProfile();
    fireEvent.click(screen.getByRole('button', { name: /Apply quick profile/i }));
    expect(screen.getByText(/Applied ✓/)).toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_DRAFT_KEY)).toContain('Arjun Mehta');

    first.unmount();
    renderWizardWithProbe();
    expect(screen.getByLabelText(/Full name/i)).toHaveValue('Arjun Mehta');
    expect(screen.getByLabelText(/Email address/i)).toHaveValue('arjun@example.com');
    expect(screen.getByLabelText(/^Location$/i)).toHaveValue('Singapore');
    expect(screen.getByLabelText(/Top skills/i)).toHaveValue('Go, Kubernetes, PostgreSQL, Terraform');
  });

  it('shows Applied ✓ when applying open-ended career intent signals', () => {
    renderWizardWithProbe();
    const box = screen.getByLabelText(/Open-Ended Career Intent/i);
    fireEvent.change(box, { target: { value: 'Remote SRE roles in Singapore with visa sponsorship' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Signals/i }));
    expect(screen.getByText(/Applied ✓ — career signals synced/i)).toBeInTheDocument();
  });

  it('rejects negative compensation (-5000) without mangling digits and caps loops at 2', () => {
    renderWizardWithProbe();
    fillManualProfile();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /2\. Pick & Tune Your Role Loops/i })).toBeInTheDocument();
    expect(screen.getByText(/Loops 1\/2/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add Custom Loop/i }));
    fireEvent.change(screen.getByLabelText(/Custom loop name/i), { target: { value: 'Staff Platform Engineer' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    expect(screen.getByText(/Loops 2\/2/i)).toBeInTheDocument();
    expect(screen.getByText(/Free pilot includes up to 2 saved Role Profiles/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    const salaryInput = screen.getByLabelText(/Minimum annual compensation/i);
    fireEvent.change(salaryInput, { target: { value: '-5000' } });
    expect(salaryInput).toHaveValue('-5000');
    expect(screen.getByText(/Compensation must be a positive number/i)).toHaveAttribute('role', 'alert');

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /3\. Regions, Work Mode & Comp/i })).toBeInTheDocument();
  });

  it('synthesizes experiences[0], baseCv.v2, and Answer Vault on manual launch and clears draft', () => {
    renderWizardWithProbe();
    fillManualProfile();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    fireEvent.change(screen.getByLabelText(/Compensation Currency/i), { target: { value: 'SGD' } });
    fireEvent.change(screen.getByLabelText(/Minimum annual compensation/i), { target: { value: '180000' } });
    fireEvent.change(screen.getByLabelText(/Notice period/i), { target: { value: '4 weeks' } });
    fireEvent.change(screen.getByLabelText(/Work authorization summary/i), { target: { value: 'Singapore Citizen' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    fireEvent.click(screen.getByRole('button', { name: /Save & Start My Autopilot/i }));
    expect(mockPush).toHaveBeenCalledWith('/autopilot');
    expect(window.localStorage.getItem(ONBOARDING_DRAFT_KEY)).toBeNull();

    const parsed = JSON.parse(screen.getByTestId('state-probe').textContent ?? '{}');
    expect(parsed.baseCv.experiences.length).toBeGreaterThan(0);
    expect(parsed.baseCv.experiences[0].bullets[0]).toContain('18m to 2m');
    expect(parsed.baseCv.v2).toBeTruthy();
    expect(parsed.loops.length).toBeLessThanOrEqual(2);
    expect(JSON.stringify(parsed.loops)).not.toMatch(/Kafka|Redis|gRPC|San Francisco/i);
    expect(parsed.answerVault.compensationExpectation).toBe('SGD 180,000');
    expect(parsed.answerVault.workAuthorizationSummary).toBe('Singapore Citizen');
    expect(parsed.answerVault.noticePeriodLabel).toBe('4 weeks');
  });
});

function LocationHarness(): ReactElement {
  const [selected, setSelected] = useState<string[]>([]);
  return <GlobalLocationPicker selected={selected} onChange={setSelected} />;
}

describe('V15-02 region picker, workspace gate, and honest preview auth', () => {
  it('adds Japan (JP) via search-click even when mouseDown fires before click', () => {
    render(<LocationHarness />);
    const combo = screen.getByRole('combobox');
    fireEvent.focus(combo);
    fireEvent.change(combo, { target: { value: 'Japan' } });
    const listbox = screen.getByRole('listbox');
    const [japanBtn] = within(listbox).getAllByRole('button', { name: /^Japan\s*JP$/i });
    if (!japanBtn) throw new Error('Japan JP option missing');
    const mouseDownEvent = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    japanBtn.dispatchEvent(mouseDownEvent);
    expect(mouseDownEvent.defaultPrevented).toBe(true);
    fireEvent.click(japanBtn);
    const chips = screen.getByRole('list', { name: /Selected locations/i });
    expect(within(chips).getByText(/Japan \(JP\)/i)).toBeInTheDocument();
  });

  it('does not trap manual users behind Drop your resume prompt when name + skills exist', () => {
    window.localStorage.setItem(
      'ja_autopilot_workspace_v2',
      JSON.stringify({
        baseCv: { ...EMPTY_BASE_CV, fullName: 'Arjun Mehta', skills: ['Go', 'Kubernetes'] },
        loops: [], jobs: [], applications: [], activityFeed: [],
        settings: {
          masterAutopilotEnabled: false, dailyApplicationCap: 15, dreamRoleThreshold: 92,
          holdDreamRolesForReview: true, pauseOnCaptchaOrLogin: true, preferVisaSponsors: true,
          blockedCompanies: [], inboundTrackingEmail: '', onboardingCompleted: true, lastCycleAtLabel: 'Now',
        },
      }),
    );
    render(
      <AutopilotProvider>
        <WorkspaceOnboardingPrompt surfaceTitle="Studio" />
      </AutopilotProvider>,
    );
    expect(screen.getByText(/Profile saved for Arjun Mehta/i)).toBeInTheDocument();
    expect(screen.queryByText(/Drop your resume/i)).toBeNull();
  });

  it('disables dead magic-link and Google buttons on /login and /signup in preview mode', () => {
    const loginView = render(<LoginPage />);
    expect(screen.getByText(/Cloud accounts open at public launch/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Magic Link Opens at Launch/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Google Sign-In Opens at Launch/i })).toBeDisabled();
    expect(screen.getByRole('link', { name: /Continue in Local Workspace/i })).toHaveAttribute('href', '/studio');
    loginView.unmount();

    render(<SignupPage />);
    expect(screen.getByText(/Cloud accounts open at public launch/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Magic Link Opens at Launch/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Google Sign-Up Opens at Launch/i })).toBeDisabled();
    expect(screen.getByRole('link', { name: /Continue in Local Workspace/i })).toHaveAttribute('href', '/studio');
  });
});
