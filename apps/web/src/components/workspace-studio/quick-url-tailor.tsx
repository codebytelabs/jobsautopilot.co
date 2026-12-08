'use client';

import { Link2 } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

export interface QuickUrlTailorProps {
  onSelectJob: (jobId: string) => void;
  loopId?: string | undefined;
}

interface ImportedFields {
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

function useQuickUrlImport(targetLoopId: string, onSelectJob: (jobId: string) => void) {
  const { importCustomJob } = useAutopilot();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = url.trim();
    if (!isValidHttpsUrl(trimmed)) {
      setError('Enter a valid https:// job URL (Greenhouse, Lever, Ashby, Workday…).');
      return;
    }
    setLoading(true);
    setError(null);
    const result = await fetchJobFieldsFromUrl(trimmed);
    setLoading(false);
    if (!result.fields) {
      setError(result.error ?? 'Could not import job URL.');
      return;
    }
    const created = importCustomJob({ url: trimmed, loopId: targetLoopId, ...result.fields });
    setUrl('');
    onSelectJob(created.id);
  }

  return { url, setUrl, loading, error, setError, handleSubmit };
}

export function QuickUrlTailor({ onSelectJob, loopId }: QuickUrlTailorProps): ReactElement {
  const { state } = useAutopilot();
  const targetLoopId = loopId ?? state.loops.find((loop) => loop.isActive)?.id ?? state.loops[0]?.id ?? '';
  const { url, setUrl, loading, error, setError, handleSubmit } = useQuickUrlImport(targetLoopId, onSelectJob);

  return (
    <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-1">
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <Link2 className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
          <input
            type="url"
            value={url}
            onChange={(e) => { setUrl(e.target.value); if (error) setError(null); }}
            placeholder="Paste job URL (Greenhouse, Lever, Ashby)…"
            aria-label="Paste any Job URL for instant tailoring"
            className="w-full rounded-lg border border-border bg-canvas py-1.5 ps-8 pe-2.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-cobalt focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cobalt"
          />
        </div>
        <button type="submit" disabled={loading || url.trim().length === 0} className="shrink-0 rounded-lg bg-cobalt-btn px-2.5 py-1.5 text-[11px] font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
          {loading ? 'Tailoring...' : 'Instant Tailor'}
        </button>
      </div>
      {error ? <p role="alert" className="text-[11px] font-medium text-amber">{error}</p> : null}
    </form>
  );
}
