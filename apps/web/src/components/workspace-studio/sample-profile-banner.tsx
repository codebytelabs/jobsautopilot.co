'use client';

import type { BaseCvProfile } from '@ja/core/types';
import { Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

interface ParseCvResponse {
  ok?: boolean;
  message?: string;
  baseCv?: BaseCvProfile;
}

async function parseUploadedCv(file: File): Promise<{ baseCv?: BaseCvProfile; error?: string }> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    const json = (await res.json()) as ParseCvResponse;
    if (!res.ok || !json.ok || !json.baseCv) return { error: json.message ?? 'Could not parse resume file.' };
    return { baseCv: json.baseCv };
  } catch {
    return { error: 'Upload failed — try a PDF, DOCX, or TXT file under 5 MB.' };
  }
}

export function SampleProfileBanner(): ReactElement | null {
  const { state, updateBaseCv } = useAutopilot();
  const [dismissed, setDismissed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (dismissed || state.baseCv.fullName !== 'Alex Rivera') return null;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    const result = await parseUploadedCv(file);
    setUploading(false);
    if (result.baseCv) updateBaseCv(result.baseCv);
    else setError(result.error ?? 'Upload failed.');
  }

  return (
    <div role="region" aria-label="Sample profile notice" className="mb-3 flex flex-col gap-2 rounded-xl border border-amber/30 bg-amber-tint px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-ink">
          Viewing Sample CV (Alex Rivera) — Drop your own PDF/DOCX to tailor real facts in 10s
        </p>
        {error ? <p role="alert" className="mt-1 text-[11px] font-medium text-amber">{error}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" aria-label="Upload your CV PDF or DOCX" onChange={(e) => void handleFileChange(e)} className="sr-only" />
        <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
          <Upload className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{uploading ? 'Parsing CV...' : 'Upload Your CV PDF/DOCX'}</span>
        </button>
        <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss sample CV banner" className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink">
          <X className="size-3.5" aria-hidden="true" />
          <span>Dismiss</span>
        </button>
      </div>
    </div>
  );
}
