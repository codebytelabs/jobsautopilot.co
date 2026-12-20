'use client';

import type { BaseCvProfile, OpenEndedIntent, ProfileLoop, StretchMode, WorkArrangement } from '@ja/core/types';
import { BrandLogo } from '@ja/ui';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { ThemeToggle } from '../shell/theme-toggle';
import {
  FREE_LOOP_LIMIT,
  clearOnboardingDraft,
  createInitialDraft,
  parseSkillsInput,
  readOnboardingDraft,
  syncDefaultLoopFromCv,
  synthesizeManualBaseCv,
  validateSalaryInput,
  validateStep1,
  writeOnboardingDraft,
  type OnboardingDraft,
  type Step1ValidationErrors,
} from './onboarding-draft';
import { StepAutonomyLaunch } from './step-autonomy-launch';
import { StepCvUpload, type OnboardingInputMode } from './step-cv-upload';
import { StepRegionsComp } from './step-regions-comp';
import { StepRoleLoops } from './step-role-loops';

const WIZARD_STEPS = ['1. Base CV', '2. Role Loops', '3. Regions & Comp', '4. Launch Autopilot'] as const;

function createCustomLoop(name: string, roleTitle: string, stretchMode: StretchMode, d: OnboardingDraft): ProfileLoop {
  return {
    id: `loop-custom-${Date.now().toString(36)}`,
    name, roleTitles: [roleTitle],
    targetCountries: d.countries.length > 0 ? d.countries : ['WORLDWIDE_REMOTE'],
    workModes: d.workModes.length > 0 ? d.workModes : ['remote'],
    minSalaryUsd: d.minSalaryUsd, currency: d.currencyCode, stretchMode, autopilotMode: d.autonomyMode,
    dreamThreshold: 92, dailyLimit: 10, visaSponsorshipNeeded: d.visaSponsorshipNeeded, isActive: true,
    highlightedSkills: d.baseCv.skills.slice(0, 5),
    accentAngle: `Tailored ${name} narrative grounded in verified Base CV facts`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function WizardHeaderBar(): ReactElement {
  return (
    <header className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><BrandLogo variant="lockup" size="md" showDomain /></Link>
          <span className="rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">2-Minute Setup</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/studio" className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">Studio</Link>
        </div>
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">Configure Your Multi-Loop Autopilot</h1>
    </header>
  );
}

function WizardProgressBar({ step, onSelectStep }: { step: number; onSelectStep: (idx: number) => void }): ReactElement {
  return (
    <nav aria-label="Onboarding progress" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {WIZARD_STEPS.map((label, idx) => {
        const isCurrent = idx === step;
        const style = isCurrent ? 'border-cobalt bg-cobalt-tint text-cobalt' : idx < step ? 'border-emerald/40 bg-emerald-tint text-emerald' : 'border-border bg-surface-subtle text-ink-tertiary';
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
    <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
      <button type="button" disabled={step === 0} onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink hover:border-border-strong disabled:opacity-40">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" /> Back
      </button>
      {step < 3 && (
        <button type="button" onClick={onNext} className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <span>Continue</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function useDraftStorageSync(
  draft: OnboardingDraft,
  setDraft: React.Dispatch<React.SetStateAction<OnboardingDraft>>,
  setInputMode: React.Dispatch<React.SetStateAction<OnboardingInputMode>>,
): void {
  const hydratedRef = useRef(false);
  useEffect(() => {
    const saved = readOnboardingDraft();
    hydratedRef.current = true;
    if (!saved) return;
    setDraft(saved);
    if (saved.baseCv.fullName || saved.skillsDraft || saved.achievement) setInputMode('manual');
  }, [setDraft, setInputMode]);
  useEffect(() => { if (hydratedRef.current) writeOnboardingDraft(draft); }, [draft]);
}

function usePersistentDraft() {
  const [draft, setDraft] = useState<OnboardingDraft>(() => createInitialDraft());
  const [inputMode, setInputMode] = useState<OnboardingInputMode>('upload');
  const [step1Errors, setStep1Errors] = useState<Step1ValidationErrors>({});
  const [salaryError, setSalaryError] = useState<string | null>(null);
  const [intentForLoops, setIntentForLoops] = useState<OpenEndedIntent | null>(null);
  useDraftStorageSync(draft, setDraft, setInputMode);

  const patchDraft = (patch: Partial<OnboardingDraft>): void => { setDraft((prev) => ({ ...prev, ...patch })); };
  const updateCv = (patch: Partial<BaseCvProfile>): void => {
    setStep1Errors((prev) => {
      const next: Step1ValidationErrors = { ...prev };
      if (patch.fullName !== undefined) delete next.fullName;
      if (patch.email !== undefined) delete next.email;
      return next;
    });
    setDraft((prev) => {
      const nextCv = { ...prev.baseCv, ...patch };
      return { ...prev, baseCv: nextCv, loops: syncDefaultLoopFromCv(prev.loops, nextCv) };
    });
  };
  const applyManual = (): void => {
    setDraft((prev) => {
      const nextCv = synthesizeManualBaseCv(prev.baseCv, prev.skillsDraft, prev.achievement);
      return { ...prev, baseCv: nextCv, loops: syncDefaultLoopFromCv(prev.loops, nextCv) };
    });
  };
  const updateSalaryInput = (raw: string): void => {
    const check = validateSalaryInput(raw);
    setSalaryError(check.error);
    setDraft((prev) => ({ ...prev, salaryInput: raw, ...(check.valid ? { minSalaryUsd: check.amount } : {}) }));
  };
  return { draft, setDraft, patchDraft, updateCv, applyManual, updateSalaryInput, inputMode, setInputMode, step1Errors, setStep1Errors, salaryError, setSalaryError, intentForLoops, setIntentForLoops };
}

function useLoopDraftActions(setDraft: React.Dispatch<React.SetStateAction<OnboardingDraft>>) {
  const toggleLoop = (id: string): void => { setDraft((p) => ({ ...p, loops: p.loops.map((l) => (l.id === id ? { ...l, isActive: !l.isActive } : l)) })); };
  const updateLoop = (id: string, patch: Partial<ProfileLoop>): void => { setDraft((p) => ({ ...p, loops: p.loops.map((l) => (l.id === id ? { ...l, ...patch } : l)) })); };
  const addLoop = (name: string, title: string, stretch: StretchMode): void => {
    setDraft((p) => (p.loops.length >= FREE_LOOP_LIMIT ? p : { ...p, loops: [...p.loops, createCustomLoop(name, title, stretch, p)] }));
  };
  const includeSuggested = (loop: ProfileLoop): void => {
    setDraft((p) => {
      const existing = p.loops.find((i) => i.id === loop.id);
      if (existing) return { ...p, loops: p.loops.map((i) => (i.id === loop.id ? { ...i, isActive: !i.isActive } : i)) };
      if (p.loops.length >= FREE_LOOP_LIMIT) return p;
      return { ...p, loops: [...p.loops, { ...loop, isActive: true }] };
    });
  };
  const toggleWorkMode = (mode: WorkArrangement): void => {
    setDraft((p) => ({ ...p, workModes: p.workModes.includes(mode) ? (p.workModes.length > 1 ? p.workModes.filter((m) => m !== mode) : p.workModes) : [...p.workModes, mode] }));
  };
  return { toggleLoop, updateLoop, addLoop, includeSuggested, toggleWorkMode };
}

function WizardStepContent({ store, loopActions, dailyCap, onLaunch }: { store: ReturnType<typeof usePersistentDraft>; loopActions: ReturnType<typeof useLoopDraftActions>; dailyCap: number; onLaunch: () => void }): ReactElement {
  const { draft } = store;
  const applyIntent = (intent: OpenEndedIntent): void => {
    store.setIntentForLoops(intent);
    store.patchDraft({
      ...(intent.parsedLocations.length > 0 ? { countries: intent.parsedLocations } : {}),
      ...(intent.visaRequired ? { visaSponsorshipNeeded: true } : {}),
      ...(intent.remotePreference ? { workModes: [intent.remotePreference] } : {}),
    });
  };
  const handleParsedCv = (parsedCv: BaseCvProfile, suggestedLoops: ProfileLoop[]): void => {
    store.setStep1Errors({});
    store.patchDraft({ baseCv: parsedCv, ...(suggestedLoops.length > 0 ? { loops: suggestedLoops.slice(0, FREE_LOOP_LIMIT) } : {}) });
  };
  const steps: readonly ReactElement[] = [
    <StepCvUpload key="cv" baseCv={draft.baseCv} inputMode={store.inputMode} skillsDraft={draft.skillsDraft} achievementDraft={draft.achievement} validationErrors={store.step1Errors} onInputModeChange={store.setInputMode} onSkillsDraftChange={(skillsDraft) => { store.patchDraft({ skillsDraft, baseCv: { ...draft.baseCv, skills: parseSkillsInput(skillsDraft) } }); }} onAchievementDraftChange={(achievement) => store.patchDraft({ achievement })} onChangeCv={store.updateCv} onApplyManual={store.applyManual} onParsedCv={handleParsedCv} onApplyIntent={applyIntent} />,
    <StepRoleLoops key="loops" baseCv={draft.baseCv} loops={draft.loops} maxLoops={FREE_LOOP_LIMIT} intent={store.intentForLoops} onToggleLoop={loopActions.toggleLoop} onUpdateLoop={loopActions.updateLoop} onAddLoop={loopActions.addLoop} onIncludeSuggested={loopActions.includeSuggested} />,
    <StepRegionsComp key="regions" selectedCountries={draft.countries} currencyCode={draft.currencyCode} workModes={draft.workModes} salaryInput={draft.salaryInput} salaryError={store.salaryError} visaSponsorshipNeeded={draft.visaSponsorshipNeeded} noticePeriod={draft.noticePeriod} workAuthorizationSummary={draft.workAuthorizationSummary} onChangeLocations={(countries) => store.patchDraft({ countries })} onChangeCurrency={(currencyCode) => store.patchDraft({ currencyCode })} onToggleWorkMode={loopActions.toggleWorkMode} onChangeSalaryInput={store.updateSalaryInput} onToggleVisa={() => store.patchDraft({ visaSponsorshipNeeded: !draft.visaSponsorshipNeeded })} onChangeNoticePeriod={(noticePeriod) => store.patchDraft({ noticePeriod })} onChangeWorkAuthorization={(workAuthorizationSummary) => store.patchDraft({ workAuthorizationSummary })} />,
    <StepAutonomyLaunch key="launch" selectedMode={draft.autonomyMode} activeLoopsCount={draft.loops.filter((l) => l.isActive).length} countriesSummary={draft.countries.join(', ')} dailyCap={dailyCap} onSelectMode={(autonomyMode) => store.patchDraft({ autonomyMode })} onLaunch={onLaunch} />,
  ];
  return steps[draft.step] ?? steps[0]!;
}

function useWizardNavigation(store: ReturnType<typeof usePersistentDraft>) {
  const canLeaveStep = (currentStep: number): boolean => {
    if (currentStep === 0) {
      const errs = validateStep1(store.draft.baseCv);
      if (errs.fullName || errs.email) { store.setStep1Errors(errs); store.setInputMode('manual'); return false; }
    }
    if (currentStep === 2) {
      const check = validateSalaryInput(store.draft.salaryInput);
      if (!check.valid) { store.setSalaryError(check.error); return false; }
    }
    return true;
  };
  const goToStep = (target: number): void => {
    if (target > store.draft.step && !canLeaveStep(store.draft.step)) return;
    store.patchDraft({ step: Math.max(0, Math.min(3, target)) });
  };
  return { canLeaveStep, goToStep };
}

function finalizeOnboardingLaunch(
  d: OnboardingDraft,
  openEndedPrompt: string | undefined,
  completeOnboarding: ReturnType<typeof useAutopilot>['completeOnboarding'],
  updateAnswerVault: ReturnType<typeof useAutopilot>['updateAnswerVault'],
): void {
  const finalBaseCv = synthesizeManualBaseCv(d.baseCv, d.skillsDraft, d.achievement);
  const configuredLoops = syncDefaultLoopFromCv(d.loops, finalBaseCv).slice(0, FREE_LOOP_LIMIT).map((loop) => ({
    ...loop, targetCountries: d.countries, workModes: d.workModes, minSalaryUsd: d.minSalaryUsd,
    currency: d.currencyCode, visaSponsorshipNeeded: d.visaSponsorshipNeeded, autopilotMode: d.autonomyMode,
  }));
  completeOnboarding({
    baseCv: finalBaseCv, loops: configuredLoops,
    settings: { masterAutopilotEnabled: d.autonomyMode !== 'copilot', holdDreamRolesForReview: d.autonomyMode === 'dream_review', preferVisaSponsors: d.visaSponsorshipNeeded, onboardingCompleted: true, openEndedPrompt },
  });
  updateAnswerVault({
    workAuthorizationSummary: d.workAuthorizationSummary.trim(), requireSponsorshipDefault: d.visaSponsorshipNeeded,
    noticePeriodLabel: d.noticePeriod.trim(), compensationExpectation: d.minSalaryUsd > 0 ? `${d.currencyCode} ${d.minSalaryUsd.toLocaleString('en-US')}` : '',
  });
  clearOnboardingDraft();
}

export function OnboardingWizard(): ReactElement {
  const router = useRouter();
  const { state, completeOnboarding, updateAnswerVault } = useAutopilot();
  const store = usePersistentDraft();
  const loopActions = useLoopDraftActions(store.setDraft);
  const { canLeaveStep, goToStep } = useWizardNavigation(store);

  const handleLaunch = (): void => {
    if (!canLeaveStep(0) || !canLeaveStep(2)) return;
    finalizeOnboardingLaunch(store.draft, store.intentForLoops?.rawPrompt, completeOnboarding, updateAnswerVault);
    router.push('/autopilot');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <WizardHeaderBar />
      <WizardProgressBar step={store.draft.step} onSelectStep={goToStep} />
      <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm sm:p-4">
        <WizardStepContent store={store} loopActions={loopActions} dailyCap={state.settings.dailyApplicationCap} onLaunch={handleLaunch} />
        <WizardFooterNav step={store.draft.step} onBack={() => goToStep(store.draft.step - 1)} onNext={() => goToStep(store.draft.step + 1)} />
      </div>
    </div>
  );
}
