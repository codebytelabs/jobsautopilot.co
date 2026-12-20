'use client';

import type { BaseCvProfile, OpenEndedIntent, ProfileLoop } from '@ja/core/types';
import { Check, CheckCircle2, FileText, Upload } from 'lucide-react';
import { useMemo, useState, type DragEvent, type ReactElement } from 'react';
import { parseOpenEndedIntent } from '../../../../../packages/core/src/tailoring/role-expander';
import { OpenIntentBox } from '../global-inputs/open-intent-box';
import { parseCvFile } from '../marketing/hero-cv-upload';
import type { Step1ValidationErrors } from './onboarding-draft';

export type OnboardingInputMode = 'upload' | 'manual';

export interface StepCvUploadProps {
  baseCv: BaseCvProfile;
  inputMode: OnboardingInputMode;
  skillsDraft: string;
  achievementDraft: string;
  validationErrors?: Step1ValidationErrors;
  onInputModeChange: (next: OnboardingInputMode) => void;
  onSkillsDraftChange: (value: string) => void;
  onAchievementDraftChange: (value: string) => void;
  onChangeCv: (patch: Partial<BaseCvProfile>) => void;
  onApplyManual: () => void;
  onParsedCv?: (cv: BaseCvProfile, loops: ProfileLoop[]) => void;
  onApplyIntent?: (intent: OpenEndedIntent) => void;
}

const ACCEPTED_CV_TYPES = '.pdf,.docx,.rtf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/rtf,text/plain';

async function uploadAndParseCv(file: File): Promise<{ ok: true; baseCv: BaseCvProfile; suggestedLoops: ProfileLoop[]; summary: string } | { ok: false; message: string }> {
  const parsed = await parseCvFile(file);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  return {
    ok: true,
    baseCv: parsed.baseCv,
    suggestedLoops: parsed.loops,
    summary: `Parsed ${file.name} (${parsed.charCount} chars · ${parsed.baseCv.skills.length} skills)`,
  };
}

function InputModeToggle({ mode, onChange }: { mode: OnboardingInputMode; onChange: (next: OnboardingInputMode) => void }): ReactElement {
  return (
    <div className="inline-flex rounded-lg border border-border bg-canvas p-0.5" role="group" aria-label="Profile input mode">
      {(['upload', 'manual'] as const).map((value) => (
        <button key={value} type="button" aria-pressed={mode === value} onClick={() => onChange(value)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${mode === value ? 'bg-surface text-cobalt shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
          {value === 'upload' ? 'Upload CV' : 'Quick manual form'}
        </button>
      ))}
    </div>
  );
}

function CvDropzoneCard({ baseCv, isDragging, onFileSelected, onDragState }: { baseCv: BaseCvProfile; isDragging: boolean; onFileSelected: (file: File | null) => void; onDragState: (dragging: boolean) => void }): ReactElement {
  const handleDrop = (e: DragEvent<HTMLLabelElement>): void => { e.preventDefault(); onDragState(false); onFileSelected(e.dataTransfer.files.item(0)); };
  const zoneClass = isDragging ? 'border-cobalt bg-cobalt-tint text-ink' : 'border-border-strong bg-surface text-ink hover:border-cobalt hover:bg-surface-subtle';
  const hasFile = baseCv.sourceFileName.trim().length > 0;
  return (
    <label htmlFor="v2-cv-upload" onDragOver={(e) => { e.preventDefault(); onDragState(true); }} onDragLeave={() => onDragState(false)} onDrop={handleDrop} className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-3 text-center ${zoneClass}`}>
      <Upload className="mb-1.5 h-5 w-5 text-cobalt" aria-hidden="true" />
      <span className="text-sm font-semibold text-ink">Drop Base CV (.pdf, .docx, .txt) or browse</span>
      <span className="mt-0.5 text-xs text-ink-tertiary">Parsed locally first — never modified or embellished</span>
      <input id="v2-cv-upload" type="file" accept={ACCEPTED_CV_TYPES} className="sr-only" onChange={(e) => onFileSelected(e.target.files?.item(0) ?? null)} />
      {hasFile ? (
        <div className="mt-2.5 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-emerald/40 bg-emerald-tint px-3 py-1 text-xs font-medium text-emerald">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{baseCv.sourceFileName.endsWith('_manual_profile.txt') ? 'Manual profile saved:' : 'Uploaded:'} {baseCv.sourceFileName}</span>
          <bdi dir="ltr" className="tabular-telemetry">{baseCv.experiences.length} roles · {baseCv.skills.length} skills</bdi>
        </div>
      ) : null}
    </label>
  );
}

function ManualIdentityFields({ baseCv, errors, onChangeCv }: { baseCv: BaseCvProfile; errors?: Step1ValidationErrors | undefined; onChangeCv: (patch: Partial<BaseCvProfile>) => void }): ReactElement {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="manual-full-name" className="mb-1 block text-xs font-medium text-ink-secondary">Full name</label>
        <input id="manual-full-name" value={baseCv.fullName} aria-invalid={Boolean(errors?.fullName)} aria-describedby={errors?.fullName ? 'manual-name-err' : undefined} onChange={(e) => onChangeCv({ fullName: e.target.value })} placeholder="e.g. Arjun Mehta" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
        {errors?.fullName ? <p id="manual-name-err" role="alert" className="mt-1 text-xs font-medium text-crimson">{errors.fullName}</p> : null}
      </div>
      <div>
        <label htmlFor="manual-email" className="mb-1 block text-xs font-medium text-ink-secondary">Email address</label>
        <input id="manual-email" type="email" value={baseCv.email ?? ''} aria-invalid={Boolean(errors?.email)} aria-describedby={errors?.email ? 'manual-email-err' : undefined} onChange={(e) => onChangeCv({ email: e.target.value })} placeholder="you@domain.com" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
        {errors?.email ? <p id="manual-email-err" role="alert" className="mt-1 text-xs font-medium text-crimson">{errors.email}</p> : null}
      </div>
    </div>
  );
}

function ManualProfileForm(props: {
  baseCv: BaseCvProfile; skillsDraft: string; achievementDraft: string; errors?: Step1ValidationErrors | undefined;
  onSkillsChange: (v: string) => void; onAchievementChange: (v: string) => void; onChangeCv: (patch: Partial<BaseCvProfile>) => void; onApplyManual: () => void;
}): ReactElement {
  const [applied, setApplied] = useState(false);
  const handleApply = (): void => { props.onApplyManual(); setApplied(true); };
  return (
    <div className="grid gap-3 rounded-xl border border-border bg-surface p-4">
      <ManualIdentityFields baseCv={props.baseCv} errors={props.errors} onChangeCv={props.onChangeCv} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="manual-role" className="mb-1 block text-xs font-medium text-ink-secondary">Current / target role</label>
          <input id="manual-role" value={props.baseCv.headline} onChange={(e) => { setApplied(false); props.onChangeCv({ headline: e.target.value }); }} placeholder="e.g. Senior Infrastructure Engineer" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
        </div>
        <div>
          <label htmlFor="manual-location" className="mb-1 block text-xs font-medium text-ink-secondary">Location</label>
          <input id="manual-location" value={props.baseCv.location} onChange={(e) => { setApplied(false); props.onChangeCv({ location: e.target.value }); }} placeholder="e.g. Singapore" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
        </div>
      </div>
      <div>
        <label htmlFor="manual-skills" className="mb-1 block text-xs font-medium text-ink-secondary">Top skills (comma-separated)</label>
        <input id="manual-skills" value={props.skillsDraft} onChange={(e) => { setApplied(false); props.onSkillsChange(e.target.value); }} placeholder="Go, Kubernetes, PostgreSQL, Terraform" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div>
        <label htmlFor="manual-achievement" className="mb-1 block text-xs font-medium text-ink-secondary">Key achievement bullet</label>
        <textarea id="manual-achievement" rows={2} value={props.achievementDraft} onChange={(e) => { setApplied(false); props.onAchievementChange(e.target.value); }} placeholder="Led multi-region migration cutting infra spend by 28%..." className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {applied ? <span role="status" className="inline-flex items-center gap-1 rounded-full border border-emerald/40 bg-emerald-tint px-2.5 py-1 text-xs font-medium text-emerald"><Check className="size-3.5" aria-hidden="true" />Applied ✓</span> : null}
        <button type="button" onClick={handleApply} className="rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">Apply quick profile</button>
      </div>
    </div>
  );
}

function StepCvUploadHeader(): ReactElement {
  return (
    <div>
      <h2 id="step-cv-heading" className="text-lg font-semibold tracking-tight text-ink">1. Upload your Base CV</h2>
      <p className="text-sm text-ink-secondary">Upload once or enter a quick profile — Autopilot re-stitches verified experience per role.</p>
    </div>
  );
}

function CvSummaryEditor({ summary, onChangeCv }: { summary: string; onChangeCv: (patch: Partial<BaseCvProfile>) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <label htmlFor="cv-summary-input" className="mb-1 block text-xs font-medium text-ink-secondary">Core summary</label>
      <textarea id="cv-summary-input" rows={3} value={summary} placeholder="e.g. 8+ years scaling distributed PostgreSQL, cloud infrastructure, and zero-downtime systems..." onChange={(e) => onChangeCv({ summary: e.target.value })} className="min-h-[72px] w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none" />
    </div>
  );
}

function useCvFileUpload(onChangeCv: StepCvUploadProps['onChangeCv'], onParsedCv?: StepCvUploadProps['onParsedCv']) {
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const handleFileSelected = async (file: File | null): Promise<void> => {
    if (!file) return;
    setIsParsing(true);
    setParseStatus(`Reading ${file.name}...`);
    const result = await uploadAndParseCv(file);
    setIsParsing(false);
    if (result.ok) {
      if (onParsedCv) onParsedCv(result.baseCv, result.suggestedLoops);
      else onChangeCv(result.baseCv);
      setParseStatus(result.summary);
      return;
    }
    onChangeCv({ sourceFileName: file.name, updatedAt: new Date().toISOString() });
    setParseStatus(result.message);
  };
  return { parseStatus, isParsing, handleFileSelected };
}

export function StepCvUpload(props: StepCvUploadProps): ReactElement {
  const [isDragging, setIsDragging] = useState(false);
  const [intentText, setIntentText] = useState('');
  const [signalsApplied, setSignalsApplied] = useState(false);
  const { parseStatus, isParsing, handleFileSelected } = useCvFileUpload(props.onChangeCv, props.onParsedCv);
  const parsedIntent = useMemo(() => (intentText.trim() ? parseOpenEndedIntent(intentText, props.baseCv) : null), [intentText, props.baseCv]);

  const applySignals = (): void => {
    if (!parsedIntent || !props.onApplyIntent) return;
    props.onApplyIntent(parsedIntent);
    setSignalsApplied(true);
  };

  return (
    <section aria-labelledby="step-cv-heading" className="space-y-3">
      <StepCvUploadHeader />
      <InputModeToggle mode={props.inputMode} onChange={props.onInputModeChange} />
      {props.inputMode === 'upload' ? (
        <CvDropzoneCard baseCv={props.baseCv} isDragging={isDragging} onFileSelected={(f) => void handleFileSelected(f)} onDragState={setIsDragging} />
      ) : (
        <ManualProfileForm baseCv={props.baseCv} skillsDraft={props.skillsDraft} achievementDraft={props.achievementDraft} errors={props.validationErrors} onSkillsChange={props.onSkillsDraftChange} onAchievementChange={props.onAchievementDraftChange} onChangeCv={props.onChangeCv} onApplyManual={props.onApplyManual} />
      )}
      {parseStatus ? <p role="status" className={`rounded-lg border border-border px-3 py-2 text-xs ${isParsing ? 'bg-cobalt-tint text-cobalt' : 'bg-surface-subtle text-ink-secondary'}`}>{parseStatus}</p> : null}
      <OpenIntentBox value={intentText} onChange={(val) => { setIntentText(val); setSignalsApplied(false); }} parsedIntent={parsedIntent} {...(props.onApplyIntent ? { onApplySignals: applySignals } : {})} />
      {signalsApplied ? <p role="status" className="inline-flex items-center gap-1 rounded-full border border-emerald/40 bg-emerald-tint px-2.5 py-1 text-xs font-medium text-emerald"><Check className="size-3.5" aria-hidden="true" />Applied ✓ — career signals synced to your loops &amp; regions.</p> : null}
      <CvSummaryEditor summary={props.baseCv.summary} onChangeCv={props.onChangeCv} />
    </section>
  );
}
