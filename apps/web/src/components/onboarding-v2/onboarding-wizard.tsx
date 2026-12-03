'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactElement } from 'react';
import type { AutopilotMode, BaseCvProfile, ProfileLoop, StretchMode, WorkArrangement } from '@ja/core/types';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { SEED_BASE_CV, SEED_LOOPS } from '../../lib/autopilot/seed-profile';
import { StepAutonomyLaunch } from './step-autonomy-launch';
import { StepCvUpload } from './step-cv-upload';
import { StepRegionsComp } from './step-regions-comp';
import { StepRoleLoops } from './step-role-loops';

const WIZARD_STEPS = ['1. Base CV', '2. Role Loops', '3. Regions & Comp', '4. Launch Autopilot'] as const;

interface WizardConfig {
  countries: string[];
  workModes: WorkArrangement[];
  minSalaryUsd: number;
  visaSponsorshipNeeded: boolean;
  autonomyMode: AutopilotMode;
}

function createCustomLoop(name: string, roleTitle: string, stretchMode: StretchMode, cfg: WizardConfig): ProfileLoop {
  return {
    id: `loop-custom-${Date.now().toString(36)}`,
    name, roleTitles: [roleTitle],
    targetCountries: cfg.countries.length > 0 ? cfg.countries : ['Remote'],
    workModes: cfg.workModes.length > 0 ? cfg.workModes : ['remote'],
    minSalaryUsd: cfg.minSalaryUsd, currency: 'USD', stretchMode, autopilotMode: cfg.autonomyMode,
    dreamThreshold: 92, dailyLimit: 10, visaSponsorshipNeeded: cfg.visaSponsorshipNeeded, isActive: true,
    highlightedSkills: SEED_BASE_CV.skills.slice(0, 5),
    accentAngle: `Tailored ${name} narrative grounded in verified Base CV facts`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function WizardProgressBar({ step, onSelectStep }: { step: number; onSelectStep: (idx: number) => void }): ReactElement {
  return (
    <nav aria-label="Onboarding progress" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {WIZARD_STEPS.map((label, idx) => {
        const isCurrent = idx === step;
        const style = isCurrent
          ? 'border-cobalt bg-cobalt-tint text-cobalt'
          : idx < step
            ? 'border-emerald/40 bg-emerald-tint text-emerald'
            : 'border-border bg-surface-subtle text-ink-tertiary';
        return (
          <button key={label} type="button" aria-current={isCurrent ? 'step' : undefined} onClick={() => onSelectStep(idx)} className={`rounded-lg border px-3 py-2 text-start text-xs font-medium transition-colors ${style}`}>
            {label}
          </button>
        );
      })}
    </nav>
  );
}

function WizardFooterNav({ step, onBack, onNext }: { step: number; onBack: () => void; onNext: () => void }): ReactElement {
  return (
    <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
      <button type="button" disabled={step === 0} onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink hover:border-border-strong disabled:opacity-40">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" /> Back
      </button>
      {step < 3 && (
        <button type="button" onClick={onNext} className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt px-4 py-2 text-xs font-semibold text-surface hover:opacity-95">
          <span>Continue</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function useWizardState() {
  const [step, setStep] = useState(0);
  const [baseCv, setBaseCv] = useState<BaseCvProfile>(SEED_BASE_CV);
  const [isSampleLoaded, setIsSampleLoaded] = useState(true);
  const [loops, setLoops] = useState<ProfileLoop[]>(SEED_LOOPS);
  const [countries, setCountries] = useState<string[]>(['US', 'UK', 'SG', 'Remote']);
  const [workModes, setWorkModes] = useState<WorkArrangement[]>(['remote', 'hybrid']);
  const [minSalaryUsd, setMinSalaryUsd] = useState(150000);
  const [visaSponsorshipNeeded, setVisaSponsorshipNeeded] = useState(true);
  const [autonomyMode, setAutonomyMode] = useState<AutopilotMode>('dream_review');

  const toggleCountry = (code: string): void => {
    setCountries((prev) => (prev.includes(code) ? (prev.length > 1 ? prev.filter((c) => c !== code) : prev) : [...prev, code]));
  };
  const toggleWorkMode = (mode: WorkArrangement): void => {
    setWorkModes((prev) => (prev.includes(mode) ? (prev.length > 1 ? prev.filter((m) => m !== mode) : prev) : [...prev, mode]));
  };
  return {
    step, setStep, baseCv, setBaseCv, isSampleLoaded, setIsSampleLoaded, loops, setLoops,
    countries, toggleCountry, workModes, toggleWorkMode, minSalaryUsd, setMinSalaryUsd,
    visaSponsorshipNeeded, setVisaSponsorshipNeeded, autonomyMode, setAutonomyMode,
  };
}

function renderActiveStep(draft: ReturnType<typeof useWizardState>, dailyCap: number, onLaunch: () => void): ReactElement {
  const handleCvPatch = (patch: Partial<BaseCvProfile>): void => {
    draft.setIsSampleLoaded(false);
    draft.setBaseCv((prev) => ({ ...prev, ...patch }));
  };
  const handleParsedCv = (parsedCv: BaseCvProfile, suggestedLoops: ProfileLoop[]): void => {
    draft.setIsSampleLoaded(false);
    draft.setBaseCv(parsedCv);
    if (suggestedLoops.length > 0) draft.setLoops(suggestedLoops);
  };
  const handleLoadSample = (): void => {
    draft.setBaseCv(SEED_BASE_CV);
    draft.setLoops(SEED_LOOPS);
    draft.setIsSampleLoaded(true);
  };
  const steps: readonly ReactElement[] = [
    <StepCvUpload key="cv" baseCv={draft.baseCv} isSampleLoaded={draft.isSampleLoaded} onChangeCv={handleCvPatch} onParsedCv={handleParsedCv} onLoadSample={handleLoadSample} />,
    <StepRoleLoops
      key="loops"
      loops={draft.loops}
      onToggleLoop={(id) => draft.setLoops((prev) => prev.map((l) => (l.id === id ? { ...l, isActive: !l.isActive } : l)))}
      onUpdateLoop={(id, patch) => draft.setLoops((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))}
      onAddLoop={(name, title, stretch) => draft.setLoops((prev) => [...prev, createCustomLoop(name, title, stretch, draft)])}
    />,
    <StepRegionsComp
      key="regions" selectedCountries={draft.countries} workModes={draft.workModes} minSalaryUsd={draft.minSalaryUsd}
      visaSponsorshipNeeded={draft.visaSponsorshipNeeded} onToggleCountry={draft.toggleCountry}
      onToggleWorkMode={draft.toggleWorkMode} onChangeSalary={draft.setMinSalaryUsd} onToggleVisa={() => draft.setVisaSponsorshipNeeded((v) => !v)}
    />,
    <StepAutonomyLaunch
      key="launch" selectedMode={draft.autonomyMode} activeLoopsCount={draft.loops.filter((l) => l.isActive).length}
      countriesSummary={draft.countries.join(', ')} dailyCap={dailyCap} onSelectMode={draft.setAutonomyMode} onLaunch={onLaunch}
    />,
  ];
  return steps[draft.step] ?? steps[0]!;
}

export function OnboardingWizard(): ReactElement {
  const router = useRouter();
  const { state, completeOnboarding } = useAutopilot();
  const draft = useWizardState();

  const handleLaunch = (): void => {
    const configuredLoops = draft.loops.map((loop) => ({
      ...loop, targetCountries: draft.countries, workModes: draft.workModes, minSalaryUsd: draft.minSalaryUsd,
      visaSponsorshipNeeded: draft.visaSponsorshipNeeded, autopilotMode: draft.autonomyMode,
    }));
    completeOnboarding({
      baseCv: draft.baseCv,
      loops: configuredLoops,
      settings: {
        masterAutopilotEnabled: draft.autonomyMode !== 'copilot',
        holdDreamRolesForReview: draft.autonomyMode === 'dream_review',
        preferVisaSponsors: draft.visaSponsorshipNeeded,
        onboardingCompleted: true,
      },
    });
    router.push('/autopilot');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2">
      <div className="space-y-1">
        <span className="text-xs font-medium text-cobalt">JobsAutopilot · 2-Minute Setup</span>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Configure Your Multi-Loop Autopilot</h1>
      </div>
      <WizardProgressBar step={draft.step} onSelectStep={draft.setStep} />
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        {renderActiveStep(draft, state.settings.dailyApplicationCap, handleLaunch)}
        <WizardFooterNav step={draft.step} onBack={() => draft.setStep((s) => Math.max(0, s - 1))} onNext={() => draft.setStep((s) => Math.min(3, s + 1))} />
      </div>
    </div>
  );
}
