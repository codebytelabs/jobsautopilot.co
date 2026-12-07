'use client';

import { AlertTriangle, CheckCircle2, ClipboardCheck, MinusCircle } from 'lucide-react';
import type { ReactElement } from 'react';
import { useState } from 'react';

type AuditRow = { label: string; passed: boolean };

type AuditResponse = {
  score: number;
  max_score: number;
  breakdown: AuditRow[];
};

async function runLinkedinAudit(text: string): Promise<AuditResponse> {
  const res = await fetch('/api/public/tools/linkedin-audit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  const payload = (await res.json()) as AuditResponse & { error?: { message: string } };
  if (!res.ok) throw new Error(payload.error?.message ?? 'Profile audit failed');
  return payload;
}

export function LinkedinAuditWidget(): ReactElement {
  const [text, setText] = useState('');
  const [result, setResult] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onAudit(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      setResult(await runLinkedinAudit(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run profile audit right now.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <LinkedinInputPanel text={text} loading={loading} onChange={setText} onAudit={() => void onAudit()} />
      <div aria-live="polite" className="space-y-4">
        {error ? (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-crimson-border bg-crimson-tint p-4 text-sm text-crimson">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
        {result ? <LinkedinAuditResultCard result={result} /> : null}
      </div>
    </div>
  );
}

function LinkedinInputPanel(props: {
  text: string;
  loading: boolean;
  onChange: (value: string) => void;
  onAudit: () => void;
}): ReactElement {
  const charCount = props.text.trim().length;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <label className="block text-sm font-medium text-ink-secondary">
        Pasted profile text (no scraping)
        <textarea
          className="mt-1.5 min-h-[12rem] w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-tertiary"
          placeholder="Paste your headline, summary, experience, education, and skills (120+ characters)..."
          value={props.text}
          onChange={(event) => props.onChange(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-tertiary">
          <bdi dir="ltr" className="tabular-telemetry">{charCount}</bdi> /{' '}
          <bdi dir="ltr" className="tabular-telemetry">120</bdi> min characters · Zero retention
        </p>
        <button
          type="button"
          disabled={props.loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:pointer-events-none disabled:opacity-50"
          onClick={props.onAudit}
        >
          <ClipboardCheck className="size-4" aria-hidden="true" />
          <span>{props.loading ? 'Auditing…' : 'Run 14-point audit'}</span>
        </button>
      </div>
    </div>
  );
}

function LinkedinAuditResultCard({ result }: { result: AuditResponse }): ReactElement {
  const pct = result.max_score > 0 ? Math.round((result.score / result.max_score) * 100) : 0;

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-tertiary uppercase">14-point rubric</p>
          <p className="mt-1 text-2xl font-semibold text-ink">
            Score <bdi dir="ltr" className="tabular-telemetry">{result.score}</bdi>
            <span className="text-sm font-normal text-ink-tertiary">
              {' / '}
              <bdi dir="ltr" className="tabular-telemetry">{result.max_score}</bdi>
            </span>
          </p>
        </div>
        <span className="tabular-telemetry rounded-full border border-cobalt-border bg-cobalt-tint px-3 py-1 text-xs font-medium text-cobalt">
          <bdi dir="ltr">{pct}%</bdi> coverage
        </span>
      </div>
      <LinkedinBreakdownList rows={result.breakdown} />
    </article>
  );
}

function LinkedinBreakdownList({ rows }: { rows: AuditRow[] }): ReactElement {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {rows.map((row) => (
        <li
          key={row.label}
          className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-ink-secondary"
        >
          {row.passed ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald" aria-hidden="true" />
          ) : (
            <MinusCircle className="size-4 shrink-0 text-amber" aria-hidden="true" />
          )}
          <span className="text-xs font-medium text-ink">{row.passed ? 'Pass' : 'Miss'}</span>
          <span className="text-ink-tertiary">—</span>
          <span className="truncate text-ink-secondary">{row.label}</span>
        </li>
      ))}
    </ul>
  );
}
