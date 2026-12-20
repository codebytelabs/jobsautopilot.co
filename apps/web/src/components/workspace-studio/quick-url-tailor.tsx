'use client';

import { FileText, Link2 } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { findDuplicatePortalJob } from '../../lib/autopilot/engine-runner';

export interface QuickUrlTailorProps {
  onSelectJob: (jobId: string) => void;
  loopId?: string | undefined;
}

type TailorMode = 'url' | 'paste';

interface ImportedFields {
  title: string;
  company: string;
  location: string;
  description: string;
}

interface PasteDraft {
  title: string;
  company: string;
  location: string;
  description: string;
}

interface ImportUrlApiResponse {
  ok?: boolean;
  message?: string;
  fields?: ImportedFields;
}

const EMPTY_PASTE: PasteDraft = { title: '', company: '', location: '', description: '' };
const FIELD_CLS = 'w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-cobalt focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cobalt';

function isValidHttpsUrl(raw: string): boolean {
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchJobFieldsFromUrl(url: string): Promise<{ fields?: ImportedFields; error?: string }> {
  try {
    const res = await fetch('/api/public/jobs/import-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const json = (await res.json()) as ImportUrlApiResponse;
    if (!res.ok || !json.ok || !json.fields) {
      return { error: json.message ?? 'Could not read posting details from that URL.' };
    }
    return { fields: json.fields };
  } catch {
    return { error: 'Could not reach the URL importer — try again shortly.' };
  }
}

function TailorModeToggle({ mode, onChange }: { mode: TailorMode; onChange: (m: TailorMode) => void }): ReactElement {
  const active = 'bg-cobalt-btn text-ink-on-cobalt';
  const idle = 'text-ink-secondary hover:text-ink';
  return (
    <div role="tablist" aria-label="Import job mode" className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-[11px] font-medium">
      <button type="button" role="tab" aria-selected={mode === 'url'} onClick={() => onChange('url')} className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${mode === 'url' ? active : idle}`}>
        <Link2 className="size-3" aria-hidden="true" /><span>Job URL</span>
      </button>
      <button type="button" role="tab" aria-selected={mode === 'paste'} onClick={() => onChange('paste')} className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${mode === 'paste' ? active : idle}`}>
        <FileText className="size-3" aria-hidden="true" /><span>Paste JD</span>
      </button>
    </div>
  );
}

function UrlInputRow(props: { url: string; loading: boolean; onChange: (v: string) => void }): ReactElement {
  return (
    <div className="flex items-center gap-1.5">
      <div className="relative min-w-0 flex-1">
        <Link2 className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
        <input
          type="url"
          value={props.url}
          onChange={(e) => props.onChange(e.target.value)}
          placeholder="Paste job URL (Greenhouse, Ashby)…"
          aria-label="Paste any Job URL for instant tailoring"
          className="w-full rounded-lg border border-border bg-canvas py-1.5 ps-8 pe-2.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-cobalt focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cobalt"
        />
      </div>
      <button type="submit" disabled={props.loading || props.url.trim().length === 0} className="shrink-0 rounded-lg bg-cobalt-btn px-2.5 py-1.5 text-[11px] font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
        {props.loading ? 'Tailoring...' : 'Instant Tailor'}
      </button>
    </div>
  );
}

function PasteJdFields(props: { draft: PasteDraft; onPatch: (patch: Partial<PasteDraft>) => void }): ReactElement {
  const ready = Boolean(props.draft.title.trim() && props.draft.company.trim() && props.draft.description.trim());
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        <input type="text" required value={props.draft.title} onChange={(e) => props.onPatch({ title: e.target.value })} placeholder="Role Title" aria-label="Role Title" className={FIELD_CLS} />
        <input type="text" required value={props.draft.company} onChange={(e) => props.onPatch({ company: e.target.value })} placeholder="Company" aria-label="Company" className={FIELD_CLS} />
      </div>
      <textarea rows={3} required value={props.draft.description} onChange={(e) => props.onPatch({ description: e.target.value })} placeholder="Paste Job Description text…" aria-label="Paste Job Description" className={FIELD_CLS} />
      <div className="flex justify-end">
        <button type="submit" disabled={!ready} className="rounded-lg bg-cobalt-btn px-2.5 py-1.5 text-[11px] font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
          Tailor from JD
        </button>
      </div>
    </div>
  );
}

function useQuickTailor(targetLoopId: string, onSelectJob: (jobId: string) => void) {
  const { state, importCustomJob } = useAutopilot();
  const [url, setUrl] = useState('');
  const [paste, setPaste] = useState<PasteDraft>(EMPTY_PASTE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const finalize = (input: { url: string; title: string; company: string; location: string; description: string }): void => {
    const existed = Boolean(findDuplicatePortalJob(state.jobs, { ...input, loopId: targetLoopId }));
    const resolved = importCustomJob({ ...input, loopId: targetLoopId });
    setStatus(`${existed ? 'Updated & tailored' : 'Tailored'} for ${resolved.company} — ${resolved.title} ✓`);
    onSelectJob(resolved.id);
  };

  async function submitUrl(): Promise<void> {
    const trimmed = url.trim();
    if (!isValidHttpsUrl(trimmed)) return setError('Enter a valid https:// job URL (Greenhouse, Lever, Ashby, Workday…).');
    setLoading(true);
    setError(null);
    const result = await fetchJobFieldsFromUrl(trimmed);
    setLoading(false);
    if (!result.fields) return setError(result.error ?? 'Could not import job URL.');
    finalize({ url: trimmed, ...result.fields });
    setUrl('');
  }

  function submitPaste(): void {
    if (!paste.title.trim() || !paste.company.trim() || !paste.description.trim()) {
      return setError('Enter Role Title, Company, and Job Description text.');
    }
    setError(null);
    finalize({ url: '', title: paste.title, company: paste.company, location: paste.location || 'Remote', description: paste.description });
    setPaste(EMPTY_PASTE);
  }

  return { url, setUrl, paste, setPaste, loading, error, setError, status, setStatus, submitUrl, submitPaste };
}

export function QuickUrlTailor({ onSelectJob, loopId }: QuickUrlTailorProps): ReactElement {
  const { state } = useAutopilot();
  const [mode, setMode] = useState<TailorMode>('url');
  const targetLoopId = loopId ?? state.loops.find((loop) => loop.isActive)?.id ?? state.loops[0]?.id ?? '';
  const tailor = useQuickTailor(targetLoopId, onSelectJob);
  const onSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (mode === 'url') void tailor.submitUrl();
    else tailor.submitPaste();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-1.5">
      <TailorModeToggle mode={mode} onChange={(m) => { setMode(m); tailor.setError(null); }} />
      {mode === 'url' ? (
        <UrlInputRow url={tailor.url} loading={tailor.loading} onChange={(v) => { tailor.setUrl(v); if (tailor.error) tailor.setError(null); if (tailor.status) tailor.setStatus(null); }} />
      ) : (
        <PasteJdFields draft={tailor.paste} onPatch={(p) => { tailor.setPaste((prev) => ({ ...prev, ...p })); if (tailor.error) tailor.setError(null); }} />
      )}
      {tailor.error ? <p role="alert" className="text-[11px] font-medium text-amber">{tailor.error}</p> : null}
      {tailor.status ? <p role="status" className="text-[11px] font-medium text-emerald">{tailor.status}</p> : null}
    </form>
  );
}
