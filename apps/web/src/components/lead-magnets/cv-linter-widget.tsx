'use client';

import type { ReactElement } from 'react';
import { useState } from 'react';

const COUNTRIES = ['us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena'] as const;

type CvLintResponse = {
  score: number;
  passed: boolean;
  errors: { field: string; message: string }[];
};

export function CvLinterWidget(): ReactElement {
  const [country, setCountry] = useState<(typeof COUNTRIES)[number]>('us');
  const [includePhoto, setIncludePhoto] = useState(false);
  const [result, setResult] = useState<CvLintResponse | null>(null);

  async function onLint(): Promise<void> {
    const res = await fetch('/api/public/tools/cv-lint', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        country,
        photo: includePhoto ? 'headshot-placeholder' : undefined,
      }),
    });
    setResult((await res.json()) as CvLintResponse);
  }

  return (
    <div className="mt-6 space-y-4">
      <label className="block text-sm text-ink-secondary">
        Target country pack
        <select className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-ink" value={country} onChange={(e) => setCountry(e.target.value as (typeof COUNTRIES)[number])}>
          {COUNTRIES.map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-ink-secondary">
        <input type="checkbox" checked={includePhoto} onChange={(e) => setIncludePhoto(e.target.checked)} />
        Include photo field (forbidden on US/UK packs)
      </label>
      <button type="button" className="rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface" onClick={() => void onLint()}>
        Lint in memory
      </button>
      {result ? <CvLintResultCard result={result} /> : null}
    </div>
  );
}

function CvLintResultCard({ result }: { result: CvLintResponse }): ReactElement {
  return (
    <article className="rounded-md border border-border bg-surface p-4">
      <p className="font-semibold text-ink">
        Score <bdi dir="ltr">{result.score}</bdi>
      </p>
      <p className="text-sm text-ink-secondary">{result.passed ? 'Passed pack rules' : 'Issues found'}</p>
      <ul className="mt-2 list-disc ps-5 text-sm text-ink-secondary">
        {result.errors.map((issue) => (
          <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>
        ))}
      </ul>
    </article>
  );
}