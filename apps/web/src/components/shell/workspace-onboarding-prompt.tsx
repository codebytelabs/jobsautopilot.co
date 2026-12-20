'use client';

import type { BaseCvProfile } from '@ja/core/types';
import { ArrowRight, CheckCircle2, FileUp, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { parseCvFile } from '../marketing/hero-cv-upload';

export function isManualProfileReady(baseCv: BaseCvProfile): boolean {
  const hasName = baseCv.fullName.trim().length > 0;
  const hasSubstance =
    baseCv.experiences.length > 0 ||
    baseCv.skills.length > 0 ||
    baseCv.summary.trim().length > 0;
  return hasName && hasSubstance;
}

function useInlineCvUpload() {
  const { completeOnboarding } = useAutopilot();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function onPickFile(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setStatus(`Parsing ${file.name}…`);
    const parsed = await parseCvFile(file);
    setBusy(false);
    if (!parsed.ok) {
      setStatus(parsed.message);
      return;
    }
    completeOnboarding({ baseCv: parsed.baseCv, loops: parsed.loops, settings: { onboardingCompleted: true } });
    setStatus(null);
  }
  return { inputRef, busy, status, onPickFile };
}

function ManualReadyCard({ baseCv, surfaceTitle }: { baseCv: BaseCvProfile; surfaceTitle: string }): ReactElement {
  return (
    <section aria-label={`${surfaceTitle} profile ready`} className="mx-auto my-8 max-w-2xl rounded-2xl border border-emerald/35 bg-surface p-8 text-center">
      <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-emerald/40 bg-emerald-tint text-emerald">
        <CheckCircle2 className="size-5" aria-hidden="true" />
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">
        Profile saved for {baseCv.fullName.trim()}
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-secondary">
        Your manual profile ({baseCv.skills.length} skills) is ready. Configure a role loop to unlock live matching and tailored CV sheets in {surfaceTitle}.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/onboarding" className="inline-flex h-10 items-center gap-2 rounded-lg bg-cobalt-btn px-4 text-sm font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          <span>Configure Role Loops</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link href="/jobs" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle">
          <span>Browse Jobs</span>
        </Link>
      </div>
    </section>
  );
}

export function WorkspaceOnboardingPrompt({ surfaceTitle }: { surfaceTitle: string }): ReactElement {
  const { state } = useAutopilot();
  const { inputRef, busy, status, onPickFile } = useInlineCvUpload();
  if (isManualProfileReady(state.baseCv)) {
    return <ManualReadyCard baseCv={state.baseCv} surfaceTitle={surfaceTitle} />;
  }
  return (
    <section aria-label={`${surfaceTitle} setup prompt`} className="mx-auto my-8 max-w-2xl rounded-2xl border border-border bg-surface p-8 text-center">
      <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-cobalt-border bg-cobalt-tint text-cobalt">
        <FileUp className="size-5" aria-hidden="true" />
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">
        Your {surfaceTitle} is ready
      </h1>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-secondary">
        Drop your resume to populate your real career facts and target tracks in seconds — or walk through the 2-minute guided setup. Nothing is pre-filled or shared.
      </p>
      <input ref={inputRef} type="file" accept=".pdf,.docx,.txt" aria-label="Upload your Base CV" className="sr-only" onChange={(e) => void onPickFile(e)} />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cobalt-btn px-4 text-sm font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50">
          <Upload className="size-4" aria-hidden="true" />
          <span>{busy ? 'Parsing CV…' : 'Drop or Upload CV (.pdf/.docx)'}</span>
        </button>
        <Link href="/onboarding" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle">
          <span>2-Min Guided Setup</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {status ? <p role="status" className="mt-3 text-xs text-ink-secondary">{status}</p> : null}
    </section>
  );
}
