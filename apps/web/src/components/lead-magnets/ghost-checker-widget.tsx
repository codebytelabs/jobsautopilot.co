'use client';

import { AlertTriangle, CheckCircle2, OctagonAlert, Radar } from 'lucide-react';
import type { ReactElement } from 'react';
import { useState } from 'react';

type GhostResponse = {
  risk: 'low' | 'medium' | 'high';
  score: number;
  signals: string[];
  confidence_note?: string;
};

const RISK_META: Record<GhostResponse['risk'], { label: string; badgeClass: string }> = {
  low: { label: 'Low risk', badgeClass: 'border-emerald-border bg-emerald-tint text-emerald' },
  medium: { label: 'Medium risk', badgeClass: 'border-amber-border bg-amber-tint text-amber' },
  high: { label: 'High risk', badgeClass: 'border-crimson-border bg-crimson-tint text-crimson' },
};

async function runGhostCheck(text: string): Promise<GhostResponse> {
  const res = await fetch('/api/public/tools/ghost-check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  const payload = (await res.json()) as GhostResponse & { error?: { message: string } };
  if (!res.ok) throw new Error(payload.error?.message ?? 'Analysis failed');
  return payload;
}

export function GhostCheckerWidget(): ReactElement {
  const [text, setText] = useState('');
  const [result, setResult] = useState<GhostResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onAnalyze(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      setResult(await runGhostCheck(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze posting right now.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <GhostInputPanel text={text} loading={loading} onChange={setText} onAnalyze={() => void onAnalyze()} />
      <div aria-live="polite" className="space-y-4">
        {error ? (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-crimson-border bg-crimson-tint p-4 text-sm text-crimson">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
        {result ? <GhostResultCard result={result} /> : null}
      </div>
    </div>
  );
}

function GhostInputPanel(props: {
  text: string;
  loading: boolean;
  onChange: (value: string) => void;
  onAnalyze: () => void;
}): ReactElement {
  const charCount = props.text.trim().length;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <label className="block text-sm font-medium text-ink-secondary">
        Job description
        <textarea
          className="mt-1.5 min-h-[10rem] w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-tertiary"
          placeholder="Paste the full job posting text (40+ characters)..."
          value={props.text}
          onChange={(event) => props.onChange(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-tertiary">
          <bdi dir="ltr" className="tabular-telemetry">{charCount}</bdi> /{' '}
          <bdi dir="ltr" className="tabular-telemetry">40</bdi> min characters
        </p>
        <button
          type="button"
          disabled={props.loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:pointer-events-none disabled:opacity-50"
          onClick={props.onAnalyze}
        >
          <Radar className="size-4" aria-hidden="true" />
          <span>{props.loading ? 'Analyzing…' : 'Analyze ghost risk'}</span>
        </button>
      </div>
    </div>
  );
}

function GhostResultCard({ result }: { result: GhostResponse }): ReactElement {
  const meta = RISK_META[result.risk];
  const Icon = result.risk === 'low' ? CheckCircle2 : result.risk === 'medium' ? AlertTriangle : OctagonAlert;

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-tertiary uppercase">Freshness telemetry</p>
          <p className="mt-1 text-2xl font-semibold text-ink">
            Score <bdi dir="ltr" className="tabular-telemetry">{result.score}</bdi>
            <span className="text-sm font-normal text-ink-tertiary"> / 100</span>
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${meta.badgeClass}`}>
          <Icon className="size-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      </div>
      {result.signals.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
          No evergreen or vague-apply risk signals detected in this text.
        </p>
      ) : (
        <ul className="list-disc space-y-1.5 ps-5 text-sm text-ink-secondary">
          {result.signals.map((signal) => <li key={signal}>{signal}</li>)}
        </ul>
      )}
      {result.confidence_note ? <p className="text-xs text-ink-tertiary">{result.confidence_note}</p> : null}
    </article>
  );
}
