'use client';

import type {
  AutopilotWorkspaceState, BaseCvProfile, OpenEndedIntent, ProfileLoop, StretchMode, WorkArrangement,
} from '@ja/core/types';
import { BrandLogo } from '@ja/ui';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { ThemeToggle } from '../shell/theme-toggle';
import {
  FREE_ACTIVE_LOOP_LIMIT, FREE_LOOP_LIMIT, clearOnboardingDraft, computeWorkspaceSignature, createDraftFromWorkspace,
  createInitialDraft, parseSkillsInput, readOnboardingDraft, syncDefaultLoopFromCv,
  synthesizeManualBaseCv, validateSalaryInput, validateStep1, writeOnboardingDraft,
  type DirtyFieldKey, type OnboardingDraft, type Step1ValidationErrors,
} from './onboarding-draft';
import { buildOnboardingCompletionPayload } from './onboarding-finalize';
import { OnboardingSummary } from './onboarding-summary';
import { clampActive, createCustomLoop, emitOnboardingQuotaBlocked, mergeDirtyKeys } from './onboarding-wizard-helpers';
import { StepAutonomyLaunch } from './step-autonomy-launch';
import { StepCvUpload, type OnboardingInputMode } from './step-cv-upload';
import { StepRegionsComp, type WorkAuthEntryPatch } from './step-regions-comp';
import { StepRoleLoops } from './step-role-loops';

const WIZARD_STEPS = ['1. Base CV', '2. Role Loops', '3. Regions & Comp', '4. Launch Autopilot'] as const;

function WizardHeaderBar({ isEditing, onCancelEdit }: { isEditing: boolean; onCancelEdit: () => void }): ReactElement {
  return (
    <header className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"><BrandLogo variant="lockup" size="md" showDomain /></Link>
          <span className="rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">{isEditing ? 'Editing Setup' : '2-Minute Setup'}</span>
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <button type="button" onClick={onCancelEdit} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel editing
            </button>
          ) : null}
          <ThemeToggle />
          <Link href="/studio" className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">Studio</Link>
        </div>
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">{isEditing ? 'Update Your Autopilot Setup' : 'Configure Your Multi-Loop Autopilot'}</h1>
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

function useFirstRunHydration(
  isHydrated: boolean,
  isConfigured: boolean,
  setDraft: React.Dispatch<React.SetStateAction<OnboardingDraft>>,
  setInputMode: React.Dispatch<React.SetStateAction<OnboardingInputMode>>,
): void {
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!isHydrated || isConfigured || hydratedRef.current) return;
    hydratedRef.current = true;
    const saved = readOnboardingDraft();
    if (!saved || saved.workspaceSignature) return;
    setDraft(saved);
    if (saved.baseCv.fullName || saved.skillsDraft || saved.achievement) setInputMode('manual');
  }, [isHydrated, isConfigured, setDraft, setInputMode]);
}

function usePersistentDraft(state: AutopilotWorkspaceState, isHydrated: boolean, isConfigured: boolean) {
  const [draft, setDraft] = useState<OnboardingDraft>(() => createInitialDraft());
  const [inputMode, setInputMode] = useState<OnboardingInputMode>('upload');
  const [step1Errors, setStep1Errors] = useState<Step1ValidationErrors>({});
  const [salaryError, setSalaryError] = useState<string | null>(null);
  const [intentForLoops, setIntentForLoops] = useState<OpenEndedIntent | null>(null);
  useFirstRunHydration(isHydrated, isConfigured, setDraft, setInputMode);

  const commitDraft = (updater: (prev: OnboardingDraft) => OnboardingDraft, dirty: readonly DirtyFieldKey[] = []): void => {
    setDraft((prev) => {
      const updated = updater(prev);
      const next = dirty.length > 0 ? { ...updated, dirtyFields: mergeDirtyKeys(updated.dirtyFields, dirty) } : updated;
      if (!isConfigured || (next.dirtyFields?.length ?? 0) > 0) writeOnboardingDraft(next);
      return next;
    });
  };
  const patchDraft = (patch: Partial<OnboardingDraft>, dirty: readonly DirtyFieldKey[] = []): void => {
    commitDraft((prev) => ({ ...prev, ...patch }), dirty);
  };
  const loadFromWorkspace = (): void => {
    const sig = computeWorkspaceSignature(state);
    const base = createDraftFromWorkspace(state);
    const saved = readOnboardingDraft(sig);
    const next = saved ? { ...base, ...saved, loops: saved.loops.length > 0 ? saved.loops : base.loops } : base;
    setDraft(next);
    setStep1Errors({});
    setSalaryError(null);
    setInputMode(next.baseCv.sourceFileName.endsWith('_manual_profile.txt') || !next.baseCv.sourceFileName ? 'manual' : 'upload');
  };
  return { draft, setDraft, commitDraft, patchDraft, loadFromWorkspace, inputMode, setInputMode, step1Errors, setStep1Errors, salaryError, setSalaryError, intentForLoops, setIntentForLoops };
}

function useDraftCvActions(store: ReturnType<typeof usePersistentDraft>) {
  const updateCv = (patch: Partial<BaseCvProfile>): void => {
    store.setStep1Errors((prev) => {
      const next: Step1ValidationErrors = { ...prev };
      if (patch.fullName !== undefined) delete next.fullName;
      if (patch.email !== undefined) delete next.email;
      return next;
    });
    store.commitDraft((prev) => {
      const nextCv = { ...prev.baseCv, ...patch };
      return { ...prev, baseCv: nextCv, loops: syncDefaultLoopFromCv(prev.loops, nextCv) };
    }, ['baseCv']);
  };
  const applyManual = (): void => {
    store.commitDraft((prev) => {
      const nextCv = synthesizeManualBaseCv(prev.baseCv, prev.skillsDraft, prev.achievement);
      return { ...prev, baseCv: nextCv, loops: syncDefaultLoopFromCv(prev.loops, nextCv) };
    }, ['baseCv', 'skillsDraft', 'achievement']);
  };
  const updateSalaryInput = (raw: string): void => {
    const check = validateSalaryInput(raw);
    store.setSalaryError(check.error);
    store.commitDraft((prev) => ({ ...prev, salaryInput: raw, ...(check.valid ? { minSalaryUsd: check.amount } : {}) }), ['salaryInput', 'minSalaryUsd']);
  };
  return { updateCv, applyManual, updateSalaryInput };
}

function useLoopDraftActions(commitDraft: (u: (p: OnboardingDraft) => OnboardingDraft, d?: readonly DirtyFieldKey[]) => void, maxLoops: number, maxActive: number) {
  const toggleLoop = (id: string): void => {
    commitDraft((p) => {
      const target = p.loops.find((l) => l.id === id);
      const activeCount = p.loops.filter((l) => l.isActive).length;
      if (target && !target.isActive && activeCount >= maxActive) { emitOnboardingQuotaBlocked('ACTIVE_LOOP_LIMIT_EXCEEDED', activeCount + 1, maxActive); return p; }
      return { ...p, loops: p.loops.map((l) => (l.id === id ? { ...l, isActive: !l.isActive } : l)) };
    }, ['loops']);
  };
  const updateLoop = (id: string, patch: Partial<ProfileLoop>): void => { commitDraft((p) => ({ ...p, loops: p.loops.map((l) => (l.id === id ? { ...l, ...patch } : l)) }), ['loops']); };
  const addLoop = (name: string, title: string, stretch: StretchMode): void => {
    commitDraft((p) => {
      if (p.loops.length >= maxLoops) { emitOnboardingQuotaBlocked('ROLE_PROFILE_LIMIT_EXCEEDED', p.loops.length + 1, maxLoops); return p; }
      return { ...p, loops: [...p.loops, createCustomLoop(name, title, stretch, p, p.loops.filter((l) => l.isActive).length < maxActive)] };
    }, ['loops']);
  };
  const includeSuggested = (loop: ProfileLoop): void => {
    commitDraft((p) => {
      const existing = p.loops.find((i) => i.id === loop.id);
      const activeCount = p.loops.filter((i) => i.isActive).length;
      if (existing) {
        if (!existing.isActive && activeCount >= maxActive) { emitOnboardingQuotaBlocked('ACTIVE_LOOP_LIMIT_EXCEEDED', activeCount + 1, maxActive); return p; }
        return { ...p, loops: p.loops.map((i) => (i.id === loop.id ? { ...i, isActive: !i.isActive } : i)) };
      }
      if (p.loops.length >= maxLoops) { emitOnboardingQuotaBlocked('ROLE_PROFILE_LIMIT_EXCEEDED', p.loops.length + 1, maxLoops); return p; }
      return { ...p, loops: [...p.loops, { ...loop, isActive: activeCount < maxActive }] };
    }, ['loops']);
  };
  const toggleWorkMode = (mode: WorkArrangement): void => {
    commitDraft((p) => ({ ...p, workModes: p.workModes.includes(mode) ? (p.workModes.length > 1 ? p.workModes.filter((m) => m !== mode) : p.workModes) : [...p.workModes, mode] }), ['workModes']);
  };
  return { toggleLoop, updateLoop, addLoop, includeSuggested, toggleWorkMode };
}

function WizardStepContent({ store, cvActions, loopActions, maxLoops, maxActiveLoops, dailyCap, isConfigured, onLaunch }: {
  store: ReturnType<typeof usePersistentDraft>; cvActions: ReturnType<typeof useDraftCvActions>; loopActions: ReturnType<typeof useLoopDraftActions>;
  maxLoops: number; maxActiveLoops: number; dailyCap: number; isConfigured: boolean; onLaunch: () => void;
}): ReactElement {
  const { draft } = store;
  const applyIntent = (intent: OpenEndedIntent): void => {
    store.setIntentForLoops(intent);
    const dirty: DirtyFieldKey[] = [];
    if (intent.parsedLocations.length > 0) dirty.push('countries');
    if (intent.visaRequired) dirty.push('visaSponsorshipNeeded');
    if (intent.remotePreference) dirty.push('workModes');
    store.patchDraft({
      ...(intent.parsedLocations.length > 0 ? { countries: intent.parsedLocations } : {}),
      ...(intent.visaRequired ? { visaSponsorshipNeeded: true } : {}),
      ...(intent.remotePreference ? { workModes: [intent.remotePreference] } : {}),
    }, dirty);
  };
  const handleParsedCv = (parsedCv: BaseCvProfile, suggestedLoops: ProfileLoop[]): void => {
    store.setStep1Errors({});
    const replaceLoops = !isConfigured && suggestedLoops.length > 0;
    store.patchDraft({ baseCv: parsedCv, ...(replaceLoops ? { loops: clampActive(suggestedLoops.slice(0, maxLoops), maxActiveLoops) } : {}) }, replaceLoops ? ['baseCv', 'loops'] : ['baseCv']);
  };
  const updateWorkAuth = (iso2: string, entry: WorkAuthEntryPatch | null): void => {
    store.commitDraft((prev) => {
      const next = { ...(prev.workAuthByCountry ?? {}) };
      if (!entry) delete next[iso2];
      else next[iso2] = { authorizedNow: entry.authorizedNow, needsSponsorship: entry.needsSponsorship, attestedAt: new Date().toISOString() };
      return { ...prev, workAuthByCountry: next };
    }, ['workAuthByCountry']);
  };
  const steps: readonly ReactElement[] = [
    <StepCvUpload key="cv" baseCv={draft.baseCv} inputMode={store.inputMode} skillsDraft={draft.skillsDraft} achievementDraft={draft.achievement} validationErrors={store.step1Errors} onInputModeChange={store.setInputMode} onSkillsDraftChange={(skillsDraft) => { store.patchDraft({ skillsDraft, baseCv: { ...draft.baseCv, skills: parseSkillsInput(skillsDraft) } }, ['skillsDraft', 'baseCv']); }} onAchievementDraftChange={(achievement) => store.patchDraft({ achievement }, ['achievement'])} onChangeCv={cvActions.updateCv} onApplyManual={cvActions.applyManual} onParsedCv={handleParsedCv} onApplyIntent={applyIntent} />,
    <StepRoleLoops key="loops" baseCv={draft.baseCv} loops={draft.loops} maxLoops={maxLoops} maxActiveLoops={maxActiveLoops} intent={store.intentForLoops} onToggleLoop={loopActions.toggleLoop} onUpdateLoop={loopActions.updateLoop} onAddLoop={loopActions.addLoop} onIncludeSuggested={loopActions.includeSuggested} />,
    <StepRegionsComp key="regions" selectedCountries={draft.countries} currencyCode={draft.currencyCode} workModes={draft.workModes} salaryInput={draft.salaryInput} salaryError={store.salaryError} visaSponsorshipNeeded={draft.visaSponsorshipNeeded} noticePeriod={draft.noticePeriod} workAuthorizationSummary={draft.workAuthorizationSummary} workAuthByCountry={draft.workAuthByCountry ?? {}} onChangeLocations={(countries) => store.patchDraft({ countries }, ['countries'])} onChangeCurrency={(currencyCode) => store.patchDraft({ currencyCode }, ['currencyCode'])} onToggleWorkMode={loopActions.toggleWorkMode} onChangeSalaryInput={cvActions.updateSalaryInput} onToggleVisa={() => store.patchDraft({ visaSponsorshipNeeded: !draft.visaSponsorshipNeeded }, ['visaSponsorshipNeeded'])} onChangeNoticePeriod={(noticePeriod) => store.patchDraft({ noticePeriod }, ['noticePeriod'])} onChangeWorkAuthorization={(workAuthorizationSummary) => store.patchDraft({ workAuthorizationSummary }, ['workAuthorizationSummary'])} onChangeWorkAuthCountry={updateWorkAuth} />,
    <StepAutonomyLaunch key="launch" selectedMode={draft.autonomyMode} activeLoopsCount={draft.loops.filter((l) => l.isActive).length} countriesSummary={draft.countries.join(', ')} dailyCap={dailyCap} submitLabel={isConfigured ? 'Save Changes' : 'Save & Start My Autopilot'} onSelectMode={(autonomyMode) => store.patchDraft({ autonomyMode }, ['autonomyMode'])} onLaunch={onLaunch} />,
  ];
  return steps[draft.step] ?? steps[0]!;
}

function useWizardNavigation(store: ReturnType<typeof usePersistentDraft>, isConfigured: boolean) {
  const canLeaveStep = (currentStep: number): boolean => {
    const dirty = new Set(store.draft.dirtyFields ?? []);
    if (currentStep === 0 && (!isConfigured || dirty.has('baseCv'))) {
      const errs = validateStep1(store.draft.baseCv);
      if (errs.fullName || errs.email) { store.setStep1Errors(errs); store.setInputMode('manual'); return false; }
    }
    if (currentStep === 2 && (!isConfigured || dirty.has('salaryInput'))) {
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

export function OnboardingWizard(): ReactElement {
  const router = useRouter();
  const { state, isHydrated, completeOnboarding } = useAutopilot();
  const entitlement = useOptionalEntitlement();
  const maxLoops = entitlement?.snapshot.roleProfilesLimit ?? FREE_LOOP_LIMIT;
  const maxActiveLoops = entitlement?.snapshot.activeLoopsLimit ?? FREE_ACTIVE_LOOP_LIMIT;
  const isConfigured = isHydrated && isWorkspaceConfigured(state);
  const [isEditing, setIsEditing] = useState(false);
  const store = usePersistentDraft(state, isHydrated, isConfigured);
  const cvActions = useDraftCvActions(store);
  const loopActions = useLoopDraftActions(store.commitDraft, maxLoops, maxActiveLoops);
  const { canLeaveStep, goToStep } = useWizardNavigation(store, isConfigured);

  const handleEditSetup = (): void => { store.loadFromWorkspace(); setIsEditing(true); };
  const handleCancelEdit = (): void => { clearOnboardingDraft(); setIsEditing(false); };
  const handleLaunch = (): void => {
    const dirty = new Set(store.draft.dirtyFields ?? []);
    if (isConfigured && dirty.size === 0) { clearOnboardingDraft(); setIsEditing(false); return; }
    if (!canLeaveStep(0) || !canLeaveStep(2)) return;
    completeOnboarding(buildOnboardingCompletionPayload(state, store.draft, dirty, isConfigured, store.intentForLoops?.rawPrompt));
    clearOnboardingDraft();
    router.push('/autopilot');
  };

  if (isConfigured && !isEditing) return <OnboardingSummary state={state} onEdit={handleEditSetup} />;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <WizardHeaderBar isEditing={isConfigured && isEditing} onCancelEdit={handleCancelEdit} />
      <WizardProgressBar step={store.draft.step} onSelectStep={goToStep} />
      <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm sm:p-4">
        <WizardStepContent store={store} cvActions={cvActions} loopActions={loopActions} maxLoops={maxLoops} maxActiveLoops={maxActiveLoops} dailyCap={state.settings.dailyApplicationCap} isConfigured={isConfigured} onLaunch={handleLaunch} />
        <WizardFooterNav step={store.draft.step} onBack={() => goToStep(store.draft.step - 1)} onNext={() => goToStep(store.draft.step + 1)} />
      </div>
    </div>
  );
}
