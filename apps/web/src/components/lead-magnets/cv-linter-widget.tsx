'use client';

import { AlertTriangle, CheckCircle2, FileCheck2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { useState } from 'react';

const COUNTRIES = [
  { code: 'us', label: 'US · Letter · No photo or DOB' },
  { code: 'uk', label: 'UK · A4 · No photo or marital status' },
  { code: 'de_dach', label: 'DE / DACH · A4 · Formal chronology' },
  { code: 'nl_eu', label: 'NL / EU · A4 · Concise Europass-safe' },
  { code: 'sg_apac', label: 'SG / APAC · A4 · COMPASS aligned' },
  { code: 'au', label: 'AU · A4 · Referee-ready structure' },
  { code: 'in', label: 'IN · A4 · Technical detail pack' },
  { code: 'gulf_mena', label: 'Gulf / MENA · A4 · Cross-border pack' },
] as const;

type CountryCode = (typeof COUNTRIES)[number]['code'];

type CvLintIssue = { field: string; message: string };

type CvLintResponse = {
  score: number;
  passed: boolean;
  errors: CvLintIssue[];
};

async function runCvLint(country: CountryCode, includePhoto: boolean): Promise<CvLintResponse> {
  const res = await fetch('/api/public/tools/cv-lint', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country, photo: includePhoto ? 'headshot-placeholder' : undefined }),
  });
  const payload = (await res.json()) as CvLintResponse & { error?: { message: string } };
  if (!res.ok) throw new Error(payload.error?.message ?? 'CV lint failed');
  return payload;
}

export function CvLinterWidget(): ReactElement {
  const [country, setCountry] = useState<CountryCode>('us');
  const [includePhoto, setIncludePhoto] = useState(false);
  const [result, setResult] = useState<CvLintResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onLint(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      setResult(await runCvLint(country, includePhoto));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run CV lint right now.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <CvLintControls
        country={country}
        includePhoto={includePhoto}
        loading={loading}
        onCountryChange={setCountry}
        onTogglePhoto={setIncludePhoto}
        onLint={() => void onLint()}
      />
      <div aria-live="polite" className="space-y-4">
        {error ? <CvLintError message={error} /> : null}
        {result ? <CvLintResultCard result={result} country={country} /> : null}
      </div>
    </div>
  );
}

function CvLintError({ message }: { message: string }): ReactElement {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-crimson-border bg-crimson-tint p-4 text-sm text-crimson">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

type CvLintControlsProps = {
  country: CountryCode;
  includePhoto: boolean;
  loading: boolean;
  onCountryChange: (code: CountryCode) => void;
  onTogglePhoto: (checked: boolean) => void;
  onLint: () => void;
};

function CvLintControls(props: CvLintControlsProps): ReactElement {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <label className="block text-sm font-medium text-ink-secondary">
        Target country pack
        <select
          className="mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink"
          value={props.country}
          onChange={(e) => props.onCountryChange(e.target.value as CountryCode)}
        >
          {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink-secondary">
        <input
          type="checkbox"
          className="size-4 accent-[var(--signal-cobalt-btn)]"
          checked={props.includePhoto}
          onChange={(e) => props.onTogglePhoto(e.target.checked)}
        />
        <span>Include headshot photo field (blocked on US/UK compliance packs)</span>
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-tertiary">
          Ephemeral memory check · <bdi dir="ltr" className="tabular-telemetry">0</bdi> bytes stored
        </p>
        <button
          type="button"
          disabled={props.loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:pointer-events-none disabled:opacity-50"
          onClick={props.onLint}
        >
          <FileCheck2 className="size-4" aria-hidden="true" />
          <span>{props.loading ? 'Linting…' : 'Lint in memory'}</span>
        </button>
      </div>
    </div>
  );
}

function CvLintResultCard({ result, country }: { result: CvLintResponse; country: CountryCode }): ReactElement {
  const statusClass = result.passed
    ? 'border-emerald-border bg-emerald-tint text-emerald'
    : 'border-crimson-border bg-crimson-tint text-crimson';

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-tertiary uppercase">
            Pack <bdi dir="ltr" className="tabular-telemetry">{country}</bdi>
          </p>
          <p className="mt-1 text-2xl font-semibold text-ink">
            Score <bdi dir="ltr" className="tabular-telemetry">{result.score}</bdi>
            <span className="text-sm font-normal text-ink-tertiary"> / 100</span>
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusClass}`}>
          {result.passed ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : <AlertTriangle className="size-3.5" aria-hidden="true" />}
          <span>{result.passed ? 'Passed pack rules' : 'Issues found'}</span>
        </span>
      </div>
      <CvLintIssuesList errors={result.errors} />
    </article>
  );
}

function CvLintIssuesList({ errors }: { errors: CvLintIssue[] }): ReactElement {
  if (errors.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
        No blocking compliance errors detected for this regional pack.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {errors.map((issue) => (
        <li
          key={`${issue.field}-${issue.message}`}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-crimson-border bg-crimson-tint/60 px-3.5 py-2.5 text-sm text-ink"
        >
          <span className="tabular-telemetry rounded border border-crimson-border bg-surface px-1.5 py-0.5 text-xs font-medium text-crimson">
            {issue.field}
          </span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}
