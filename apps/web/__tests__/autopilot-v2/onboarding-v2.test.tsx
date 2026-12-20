// @vitest-environment jsdom
import React, { type ReactElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import type { AutopilotWorkspaceState, ProfileLoop } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { ONBOARDING_DRAFT_KEY } from '../../src/components/onboarding-v2/onboarding-draft';
import { OnboardingWizard } from '../../src/components/onboarding-v2/onboarding-wizard';
import { ProfilesStudio } from '../../src/components/profiles/profiles-studio';
import { PricingSection } from '../../src/components/marketing/pricing-section';
import { AutopilotProvider, useAutopilot } from '../../src/lib/autopilot/autopilot-provider';
import { STORAGE_KEY } from '../../src/lib/autopilot/cloud-sync';
import { EMPTY_BASE_CV } from '../../src/lib/autopilot/seed-state';
import { buildSoftwareApplicationNode } from '../../src/lib/seo/site-metadata';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: (): string => '/onboarding',
  useRouter: (): { push: typeof mockPush } => ({ push: mockPush }),
}));

function stubWorkspaceFetch(): void {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, persistence: 'demo' }) })));
}

function makeLoop(id: string, name: string, countries: string[], currency: string, salary: number, isActive: boolean): ProfileLoop {
  return {
    id, name, roleTitles: [name], targetCountries: countries, workModes: ['remote'], minSalaryUsd: salary, currency,
    stretchMode: 'smart_restitch', autopilotMode: 'dream_review', dreamThreshold: 92, dailyLimit: 10,
    visaSponsorshipNeeded: false, isActive, highlightedSkills: ['Go'], accentAngle: `Focus on ${name}`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function buildConfiguredWorkspace(loops: ProfileLoop[]): AutopilotWorkspaceState {
  return {
    baseCv: {
      ...EMPTY_BASE_CV,
      fullName: 'Mei Lin Tan', headline: 'Principal Platform Engineer', email: 'mei@example.com',
      location: 'Tokyo', skills: ['Go', 'Kubernetes'], sourceFileName: 'mei_cv.pdf', updatedAt: '2026-12-01T00:00:00.000Z',
      experiences: [{ id: 'exp-1', roleTitle: 'Principal Engineer', company: 'Acme', period: '2022–Present', location: 'Tokyo', bullets: ['Scaled Go clusters 4x.'] }],
    },
    loops, jobs: [], applications: [], activityFeed: [],
    settings: {
      masterAutopilotEnabled: false, dailyApplicationCap: 10, dreamRoleThreshold: 92, holdDreamRolesForReview: true,
      pauseOnCaptchaOrLogin: true, preferVisaSponsors: false, blockedCompanies: [], inboundTrackingEmail: '',
      onboardingCompleted: true, lastCycleAtLabel: 'Now',
    },
    answerVault: {
      ...DEFAULT_ANSWER_VAULT,
      noticePeriodLabel: '6 weeks',
      workAuthorizationSummary: 'Japan PR',
      workAuthByCountry: { JP: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-01T00:00:00.000Z' } },
    },
    schemaVersion: 2, workspaceKind: 'pilot',
  };
}

function StateProbe(): ReactElement {
  const { state } = useAutopilot();
  return <pre data-testid="state-probe">{JSON.stringify(state)}</pre>;
}

function renderOnboarding(): ReturnType<typeof render> {
  return render(<AutopilotProvider><OnboardingWizard /><StateProbe /></AutopilotProvider>);
}

function readProbedState(): AutopilotWorkspaceState {
  return JSON.parse(screen.getByTestId('state-probe').textContent ?? '{}') as AutopilotWorkspaceState;
}

describe('onboarding v2 wizard (/onboarding)', () => {
  beforeEach(() => { window.localStorage.clear(); mockPush.mockReset(); stubWorkspaceFetch(); });

  it('completes all 4 wizard steps and navigates to /autopilot on launch', () => {
    renderOnboarding();
    expect(screen.getByRole('heading', { name: /1\. Upload your Base CV/i })).toBeInTheDocument();
    expect(screen.queryByText(/Alex Rivera/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Quick manual form/i }));
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Priya Nair' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'priya.nair@example.com' } });
    fireEvent.change(screen.getByLabelText(/Current \/ target role/i), { target: { value: 'Staff Backend Engineer' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply quick profile/i }));

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /2\. Pick & Tune Your Role Loops/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /3\. Regions, Work Mode & Comp/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('heading', { name: /4\. Hybrid Autopilot Autonomy/i })).toBeInTheDocument();

    const fullRadio = screen.getByRole('radio', { name: /Auto-Prep Packets/i });
    fireEvent.click(fullRadio);
    expect(fullRadio).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Save & Start My Autopilot/i }));
    expect(mockPush).toHaveBeenCalledWith('/autopilot');
  });

  it('opens configured workspace in read-only summary, ignores stale draft, and cancels without mutating', () => {
    const seed = buildConfiguredWorkspace([
      makeLoop('loop-jp', 'JP Infra', ['JP'], 'JPY', 18000000, true),
      makeLoop('loop-eu', 'EU SRE', ['DE'], 'EUR', 110000, false),
      makeLoop('loop-sg', 'SG Platform', ['SG'], 'SGD', 165000, false),
    ]);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    window.localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify({
      step: 0, workspaceSignature: 'stale-other-workspace',
      baseCv: { ...EMPTY_BASE_CV, fullName: 'Wrong User', email: 'wrong@example.com' }, loops: [],
    }));

    renderOnboarding();
    expect(screen.getByRole('heading', { name: /Your Workspace Setup/i })).toBeInTheDocument();
    expect(screen.getByText('Principal Platform Engineer')).toBeInTheDocument();
    expect(screen.getByText('mei@example.com')).toBeInTheDocument();
    expect(screen.getByText(/1 active · 3 saved/i)).toBeInTheDocument();
    expect(screen.getByText(/JPY 18,000,000/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return to Studio/i })).toHaveAttribute('href', '/studio');

    fireEvent.click(screen.getByRole('button', { name: /Edit setup/i }));
    expect(screen.queryByText('Wrong User')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /2\. Role Loops/i }));
    expect(screen.getByText(/Loops 3\/2/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /3\. Regions & Comp/i }));
    fireEvent.change(screen.getByLabelText(/Notice period/i), { target: { value: '8 weeks' } });
    expect(window.localStorage.getItem(ONBOARDING_DRAFT_KEY)).toContain('8 weeks');

    fireEvent.click(screen.getByRole('button', { name: /Cancel editing/i }));
    expect(screen.getByRole('heading', { name: /Your Workspace Setup/i })).toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_DRAFT_KEY)).toBeNull();
    expect(readProbedState().answerVault?.noticePeriodLabel).toBe('6 weeks');
    expect(readProbedState().loops).toHaveLength(3);
  });

  it('preserves state on no-op save and patches only dirty fields on edit save', () => {
    const seed = buildConfiguredWorkspace([
      makeLoop('loop-jp', 'JP Infra', ['JP'], 'JPY', 18000000, true),
      makeLoop('loop-eu', 'EU SRE', ['DE'], 'EUR', 110000, false),
    ]);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    renderOnboarding();
    const beforeRaw = screen.getByTestId('state-probe').textContent;

    fireEvent.click(screen.getByRole('button', { name: /Edit setup/i }));
    fireEvent.click(screen.getByRole('button', { name: /4\. Launch Autopilot/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByTestId('state-probe').textContent).toBe(beforeRaw);

    fireEvent.click(screen.getByRole('button', { name: /Edit setup/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\. Regions & Comp/i }));
    fireEvent.change(screen.getByLabelText(/Notice period/i), { target: { value: '2 weeks' } });
    fireEvent.click(screen.getByRole('button', { name: /4\. Launch Autopilot/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(mockPush).toHaveBeenCalledWith('/autopilot');
    const after = readProbedState();
    expect(after.answerVault?.noticePeriodLabel).toBe('2 weeks');
    expect(after.answerVault?.workAuthByCountry?.JP?.authorizedNow).toBe(true);
    expect(after.loops[0]).toMatchObject({ id: 'loop-jp', targetCountries: ['JP'], currency: 'JPY', minSalaryUsd: 18000000 });
    expect(after.loops[1]).toMatchObject({ id: 'loop-eu', targetCountries: ['DE'], currency: 'EUR', minSalaryUsd: 110000 });
    expect(after.baseCv.updatedAt).toBe('2026-12-01T00:00:00.000Z');
  });

  it('enforces quota caps on /profiles while allowing edits and deactivation when over limit', () => {
    const seed = buildConfiguredWorkspace([makeLoop('loop-1', 'Primary Loop', ['JP'], 'JPY', 15000000, true)]);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    const view = render(<AutopilotProvider><ProfilesStudio /><StateProbe /></AutopilotProvider>);

    fireEvent.click(screen.getByRole('button', { name: /Add Role Profile/i }));
    fireEvent.change(screen.getByLabelText(/New role profile name/i), { target: { value: 'Second Active' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Profile/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/ACTIVE_LOOP_LIMIT_EXCEEDED/);
    expect(readProbedState().loops).toHaveLength(1);

    fireEvent.click(screen.getByLabelText(/Activate immediately/i));
    fireEvent.click(screen.getByRole('button', { name: /Create Profile/i }));
    expect(readProbedState().loops).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /Loop Paused/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/ACTIVE_LOOP_LIMIT_EXCEEDED/);

    fireEvent.click(screen.getByRole('button', { name: /Add Role Profile/i }));
    fireEvent.change(screen.getByLabelText(/New role profile name/i), { target: { value: 'Third Loop' } });
    fireEvent.click(screen.getByLabelText(/Activate immediately/i));
    fireEvent.click(screen.getByRole('button', { name: /Create Profile/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/ROLE_PROFILE_LIMIT_EXCEEDED/);
    expect(readProbedState().loops).toHaveLength(2);
    view.unmount();

    const overCap = buildConfiguredWorkspace([
      makeLoop('l-1', 'Loop One', ['JP'], 'JPY', 15000000, true),
      makeLoop('l-2', 'Loop Two', ['SG'], 'SGD', 140000, true),
      makeLoop('l-3', 'Loop Three', ['DE'], 'EUR', 100000, false),
    ]);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overCap));
    render(<AutopilotProvider><ProfilesStudio /><StateProbe /></AutopilotProvider>);
    fireEvent.change(screen.getByLabelText(/Loop Name/i), { target: { value: 'Loop One Renamed' } });
    expect(readProbedState().loops[0]?.name).toBe('Loop One Renamed');
    fireEvent.click(screen.getByRole('button', { name: /● Loop Active/i }));
    expect(readProbedState().loops[0]?.isActive).toBe(false);
  });

  it('aligns Free Explorer pilot copy in PricingSection and SEO metadata', () => {
    render(<PricingSection />);
    expect(screen.getAllByText(/3 shared PDF\/DOCX downloads \(pilot allowance — Print\/preview\/copy free\)/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/watermark-free/i)).toBeNull();
    const jsonLd = buildSoftwareApplicationNode();
    const offers = jsonLd.offers as Array<{ name: string; description: string }>;
    const freeOffer = offers.find((o) => o.name === 'Free Explorer');
    expect(freeOffer?.description).toContain('3 shared PDF/DOCX downloads (pilot allowance — Print/preview/copy free)');
  });

  it('passes WCAG 2.2 AA accessibility audit across steps in LTR and RTL layouts', async () => {
    const ltrView = renderOnboarding();
    expect(await axe(ltrView.container)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await axe(ltrView.container)).toHaveNoViolations();
    ltrView.unmount();

    const rtlView = render(<div dir="rtl" lang="ar"><AutopilotProvider><OnboardingWizard /></AutopilotProvider></div>);
    expect(await axe(rtlView.container)).toHaveNoViolations();
  });
});
