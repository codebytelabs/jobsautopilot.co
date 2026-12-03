'use client';

import type { ReactElement } from 'react';
import { useState } from 'react';

type AuditRow = { label: string; passed: boolean };

type AuditResponse = {
  score: number;
  max_score: number;
  breakdown: AuditRow[];
};

export function LinkedinAuditWidget(): ReactElement {
  const [text, setText] = useState('');
  const [result, setResult] = useState<AuditResponse | null>(null);

  async function onAudit(): Promise<void> {
    const res = await fetch('/api/public/tools/linkedin-audit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    setResult((await res.json()) as AuditResponse);
  }

  return (
    <div className="mt-6 space-y-4">
      <label className="block text-sm text-ink-secondary">
        Pasted profile text (no scraping)
        <textarea
          className="mt-1 min-h-[12rem] w-full rounded-md border border-border bg-canvas px-3 py-2 text-ink"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <button type="button" className="rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface" onClick={() => void onAudit()}>
        Run 14-point audit
      </button>
      {result ? <LinkedinAuditResultCard result={result} /> : null}
    </div>
  );
}

function LinkedinAuditResultCard({ result }: { result: AuditResponse }): ReactElement {
  return (
    <article className="rounded-md border border-border bg-surface p-4">
      <p className="font-semibold text-ink">
        Score <bdi dir="ltr">{result.score}</bdi> / <bdi dir="ltr">{result.max_score}</bdi>
      </p>
      <ul className="mt-3 space-y-1 text-sm text-ink-secondary">
        {result.breakdown.map((row) => (
          <li key={row.label}>
            {row.passed ? 'Pass' : 'Miss'} — {row.label}
          </li>
        ))}
      </ul>
    </article>
  );
}