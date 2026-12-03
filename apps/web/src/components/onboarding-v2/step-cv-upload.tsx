'use client';

import { CheckCircle2, FileText, Plus, Upload, X, Zap } from 'lucide-react';
import { useState, type DragEvent, type ReactElement } from 'react';
import type { BaseCvProfile, ProfileLoop } from '@ja/core/types';

export interface StepCvUploadProps {
  baseCv: BaseCvProfile;
  isSampleLoaded: boolean;
  onChangeCv: (patch: Partial<BaseCvProfile>) => void;
  onParsedCv?: (cv: BaseCvProfile, loops: ProfileLoop[]) => void;
  onLoadSample: () => void;
}

const ACCEPTED_CV_TYPES = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function CvDropzoneCard({
  baseCv,
  isDragging,
  onFileSelected,
  onDragState,
}: {
  baseCv: BaseCvProfile;
  isDragging: boolean;
  onFileSelected: (file: File | null) => void;
  onDragState: (dragging: boolean) => void;
}): ReactElement {
  const handleDrop = (e: DragEvent<HTMLLabelElement>): void => {
    e.preventDefault();
    onDragState(false);
    onFileSelected(e.dataTransfer.files.item(0));
  };
  const zoneClass = isDragging
    ? 'border-cobalt bg-cobalt-tint'
    : 'border-border-strong bg-surface-subtle hover:border-cobalt';

  return (
    <label
      htmlFor="v2-cv-upload"
      onDragOver={(e) => { e.preventDefault(); onDragState(true); }}
      onDragLeave={() => onDragState(false)}
      onDrop={handleDrop}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-5 text-center transition-colors ${zoneClass}`}
    >
      <Upload className="mb-2 h-5 w-5 text-cobalt" aria-hidden="true" />
      <span className="text-sm font-semibold text-ink">Drop your Base CV (.pdf or .docx) or browse</span>
      <span className="mt-1 text-xs text-ink-secondary">Parsed locally in seconds — never alters your verified work history</span>
      <input id="v2-cv-upload" type="file" accept={ACCEPTED_CV_TYPES} className="sr-only" onChange={(e) => onFileSelected(e.target.files?.item(0) ?? null)} />
      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald/40 bg-emerald-tint px-3 py-1 text-xs font-medium text-emerald">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Uploaded: {baseCv.sourceFileName}</span>
        <bdi dir="ltr" className="tabular-telemetry">· {baseCv.experiences.length} roles · {baseCv.skills.length} skills</bdi>
      </div>
    </label>
  );
}

function SkillsEditor({ skills, onChangeSkills }: { skills: string[]; onChangeSkills: (next: string[]) => void }): ReactElement {
  const [draftSkill, setDraftSkill] = useState('');
  const addSkill = (): void => {
    const clean = draftSkill.trim();
    if (!clean || skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    onChangeSkills([...skills, clean]);
    setDraftSkill('');
  };

  return (
    <div>
      <span className="mb-2 block text-xs font-medium text-ink-secondary">Verified Skills ({skills.length})</span>
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span key={skill} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs text-ink">
            <span>{skill}</span>
            <button type="button" aria-label={`Remove ${skill}`} onClick={() => onChangeSkills(skills.filter((s) => s !== skill))} className="text-ink-tertiary hover:text-crimson">
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input type="text" aria-label="Add skill" value={draftSkill} onChange={(e) => setDraftSkill(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} placeholder="Add a verified skill (e.g. Rust)" className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
        <button type="button" onClick={addSkill} className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add
        </button>
      </div>
    </div>
  );
}

function CvPreviewFields({ baseCv, onChangeCv }: { baseCv: BaseCvProfile; onChangeCv: (patch: Partial<BaseCvProfile>) => void }): ReactElement {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div>
        <label htmlFor="cv-headline-input" className="mb-1.5 block text-xs font-medium text-ink-secondary">Target Headline</label>
        <input id="cv-headline-input" type="text" value={baseCv.headline} onChange={(e) => onChangeCv({ headline: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div>
        <label htmlFor="cv-summary-input" className="mb-1.5 block text-xs font-medium text-ink-secondary">Core Summary</label>
        <textarea id="cv-summary-input" rows={3} value={baseCv.summary} onChange={(e) => onChangeCv({ summary: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <SkillsEditor skills={baseCv.skills} onChangeSkills={(skills) => onChangeCv({ skills })} />
    </div>
  );
}

async function uploadAndParseCv(file: File): Promise<{ ok: true; baseCv: BaseCvProfile; suggestedLoops: ProfileLoop[]; summary: string } | { ok: false; message: string }> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    const json = (await res.json()) as { ok?: boolean; baseCv?: BaseCvProfile; suggestedLoops?: ProfileLoop[]; charCount?: number; message?: string };
    if (!res.ok || !json.ok || !json.baseCv) return { ok: false, message: json.message ?? 'Could not parse CV file.' };
    return {
      ok: true,
      baseCv: json.baseCv,
      suggestedLoops: json.suggestedLoops ?? [],
      summary: `Parsed ${file.name} (${json.charCount ?? 0} chars · ${json.baseCv.skills.length} skills extracted)`,
    };
  } catch {
    return { ok: false, message: 'Network error while reading file.' };
  }
}

export function StepCvUpload({ baseCv, isSampleLoaded, onChangeCv, onParsedCv, onLoadSample }: StepCvUploadProps): ReactElement {
  const [isDragging, setIsDragging] = useState(false);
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

  return (
    <section aria-labelledby="step-cv-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="step-cv-heading" className="text-lg font-semibold tracking-tight text-ink">1. Upload your Base CV</h2>
          <p className="text-sm text-ink-secondary">Upload once — Autopilot re-stitches your real experience for every role.</p>
        </div>
        <button type="button" onClick={onLoadSample} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${isSampleLoaded ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink hover:border-cobalt'}`}>
          <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Load Sample Senior CV (Alex Rivera)
        </button>
      </div>
      <CvDropzoneCard baseCv={baseCv} isDragging={isDragging} onFileSelected={(f) => void handleFileSelected(f)} onDragState={setIsDragging} />
      {parseStatus ? (
        <p role="status" className={`rounded-lg border border-border px-3 py-2 text-xs ${isParsing ? 'bg-cobalt-tint text-cobalt' : 'bg-surface-subtle text-ink-secondary'}`}>
          {parseStatus}
        </p>
      ) : null}
      <CvPreviewFields baseCv={baseCv} onChangeCv={onChangeCv} />
    </section>
  );
}
