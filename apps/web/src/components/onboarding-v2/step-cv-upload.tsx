'use client';

import type { BaseCvProfile, OpenEndedIntent, ProfileLoop } from '@ja/core/types';
import { CheckCircle2, Compass, FileText, Upload } from 'lucide-react';
import { useMemo, useState, type DragEvent, type ReactElement } from 'react';
import { parseOpenEndedIntent } from '../../../../../packages/core/src/tailoring/role-expander';
import { OpenIntentBox } from '../global-inputs/open-intent-box';

export interface StepCvUploadProps {
  baseCv: BaseCvProfile;
  isSampleLoaded: boolean;
  onChangeCv: (patch: Partial<BaseCvProfile>) => void;
  onParsedCv?: (cv: BaseCvProfile, loops: ProfileLoop[]) => void;
  onLoadSample: () => void;
  onApplyIntent?: (intent: OpenEndedIntent) => void;
}

type InputMode = 'upload' | 'manual';
const ACCEPTED_CV_TYPES = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

async function uploadAndParseCv(file: File): Promise<{ ok: true; baseCv: BaseCvProfile; suggestedLoops: ProfileLoop[]; summary: string } | { ok: false; message: string }> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    const json = (await res.json()) as { ok?: boolean; baseCv?: BaseCvProfile; suggestedLoops?: ProfileLoop[]; charCount?: number; message?: string };
    if (!res.ok || !json.ok || !json.baseCv) return { ok: false, message: json.message ?? 'Could not parse CV file.' };
    return { ok: true, baseCv: json.baseCv, suggestedLoops: json.suggestedLoops ?? [], summary: `Parsed ${file.name} (${json.charCount ?? 0} chars · ${json.baseCv.skills.length} skills)` };
  } catch {
    return { ok: false, message: 'Network error while reading file.' };
  }
}

function InputModeToggle({ mode, onChange }: { mode: InputMode; onChange: (next: InputMode) => void }): ReactElement {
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
    <label htmlFor="v2-cv-upload" onDragOver={(e) => { e.preventDefault(); onDragState(true); }} onDragLeave={() => onDragState(false)} onDrop={handleDrop} className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-4 text-center ${zoneClass}`}>
      <Upload className="mb-1.5 h-5 w-5 text-cobalt" aria-hidden="true" />
      <span className="text-sm font-semibold text-ink">Drop Base CV (.pdf, .docx, .txt) or browse</span>
      <span className="mt-0.5 text-xs text-ink-tertiary">Parsed locally first — never modified or embellished</span>
      <input id="v2-cv-upload" type="file" accept={ACCEPTED_CV_TYPES} className="sr-only" onChange={(e) => onFileSelected(e.target.files?.item(0) ?? null)} />
      {hasFile ? (
        <div className="mt-2.5 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-emerald/40 bg-emerald-tint px-3 py-1 text-xs font-medium text-emerald">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Uploaded: {baseCv.sourceFileName}</span>
          <bdi dir="ltr" className="tabular-telemetry">{baseCv.experiences.length} roles · {baseCv.skills.length} skills</bdi>
        </div>
      ) : null}
    </label>
  );
}

function ManualProfileForm({ baseCv, onChangeCv }: { baseCv: BaseCvProfile; onChangeCv: (patch: Partial<BaseCvProfile>) => void }): ReactElement {
  const [skillsDraft, setSkillsDraft] = useState(baseCv.skills.slice(0, 6).join(', '));
  const [achievement, setAchievement] = useState(baseCv.experiences[0]?.bullets[0] ?? '');
  const applyManual = (): void => {
    const skills = skillsDraft.split(',').map((s) => s.trim()).filter(Boolean);
    const experiences = [...baseCv.experiences];
    const head = experiences[0];
    if (head && achievement.trim()) experiences[0] = { ...head, bullets: [achievement.trim(), ...head.bullets.slice(1)] };
    onChangeCv({ skills: skills.length > 0 ? skills : baseCv.skills, experiences, sourceFileName: `${baseCv.fullName.replace(/\s+/g, '_')}_manual_profile.txt`, updatedAt: new Date().toISOString() });
  };
  return (
    <div className="grid gap-3 rounded-xl border border-border bg-surface p-4">
      <div>
        <label htmlFor="manual-full-name" className="mb-1 block text-xs font-medium text-ink-secondary">Full name</label>
        <input id="manual-full-name" value={baseCv.fullName} onChange={(e) => onChangeCv({ fullName: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div>
        <label htmlFor="manual-role" className="mb-1 block text-xs font-medium text-ink-secondary">Current / target role</label>
        <input id="manual-role" value={baseCv.headline} onChange={(e) => onChangeCv({ headline: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div>
        <label htmlFor="manual-skills" className="mb-1 block text-xs font-medium text-ink-secondary">Top skills (comma-separated)</label>
        <input id="manual-skills" value={skillsDraft} onChange={(e) => setSkillsDraft(e.target.value)} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div>
        <label htmlFor="manual-achievement" className="mb-1 block text-xs font-medium text-ink-secondary">Key achievement bullet</label>
        <textarea id="manual-achievement" rows={2} value={achievement} onChange={(e) => setAchievement(e.target.value)} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={applyManual} className="rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">Apply quick profile</button>
      </div>
    </div>
  );
}

function StepCvUploadHeader({
  isSampleLoaded,
  onLoadSample,
}: {
  isSampleLoaded: boolean;
  onLoadSample: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="step-cv-heading" className="text-lg font-semibold tracking-tight text-ink">1. Upload your Base CV</h2>
        <p className="text-sm text-ink-secondary">Upload once or enter a quick profile — Autopilot re-stitches verified experience per role.</p>
      </div>
      <button type="button" onClick={onLoadSample} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${isSampleLoaded ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink hover:border-cobalt'}`}>
        <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Load Sample Senior CV (Alex Rivera)
      </button>
    </div>
  );
}

function CvSummaryEditor({ summary, onChangeCv }: { summary: string; onChangeCv: (patch: Partial<BaseCvProfile>) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <label htmlFor="cv-summary-input" className="mb-1.5 block text-xs font-medium text-ink-secondary">Core summary</label>
      <textarea id="cv-summary-input" rows={2} value={summary} onChange={(e) => onChangeCv({ summary: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
    </div>
  );
}

export function StepCvUpload({ baseCv, isSampleLoaded, onChangeCv, onParsedCv, onLoadSample, onApplyIntent }: StepCvUploadProps): ReactElement {
  const [inputMode, setInputMode] = useState<InputMode>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [intentText, setIntentText] = useState('');
  const parsedIntent = useMemo(() => (intentText.trim() ? parseOpenEndedIntent(intentText, baseCv) : null), [intentText, baseCv]);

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

  return (
    <section aria-labelledby="step-cv-heading" className="space-y-4">
      <StepCvUploadHeader isSampleLoaded={isSampleLoaded} onLoadSample={onLoadSample} />
      <InputModeToggle mode={inputMode} onChange={setInputMode} />
      {inputMode === 'upload' ? (
        <CvDropzoneCard baseCv={baseCv} isDragging={isDragging} onFileSelected={(f) => void handleFileSelected(f)} onDragState={setIsDragging} />
      ) : (
        <ManualProfileForm baseCv={baseCv} onChangeCv={onChangeCv} />
      )}
      {parseStatus ? <p role="status" className={`rounded-lg border border-border px-3 py-2 text-xs ${isParsing ? 'bg-cobalt-tint text-cobalt' : 'bg-surface-subtle text-ink-secondary'}`}>{parseStatus}</p> : null}
      <OpenIntentBox value={intentText} onChange={setIntentText} parsedIntent={parsedIntent} {...(onApplyIntent ? { onApplySignals: () => { if (parsedIntent) onApplyIntent(parsedIntent); } } : {})} />
      <CvSummaryEditor summary={baseCv.summary} onChangeCv={onChangeCv} />
    </section>
  );
}