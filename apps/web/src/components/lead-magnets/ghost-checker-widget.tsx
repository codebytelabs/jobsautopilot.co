'use client';

import type { ReactElement, ReactNode } from 'react';
import { useState } from 'react';

type GhostResponse = {
  risk: 'low' | 'medium' | 'high';
  score: number;
  signals: string[];
};

export function GhostCheckerWidget(): ReactElement {
  const [text, setText] = useState('');
  const [result, setResult] = useState<GhostResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onAnalyze(): Promise<void> {
    setError(null);
    const res = await fetch('/api/public/tools/ghost-check', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const payload = (await res.json()) as GhostResponse & { error?: { message: string } };
    if (!res.ok) {
      setError(payload.error?.message ?? 'Analysis failed');
      setResult(null);
      return;
    }
    setResult(payload);
  }

  return (
    <div className="mt-6 space-y-4">
      <label className="block text-sm text-ink-secondary">
        Job description
        <textarea
          className="mt-1 min-h-[10rem] w-full rounded-md border border-border bg-canvas px-3 py-2 text-ink"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <button type="button" className="rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface" onClick={() => void onAnalyze()}>
        Analyze ghost risk
      </button>
      {error ? <p className="text-sm text-crimson">{error}</p> : null}
      {result ? <MotionRisk label={`${result.risk} risk`} score={result.score} signals={result.signals} /> : null}
    </div>
  );
}

function MotionRisk({
  label,
  score,
  signals,
}: {
  label: string;
  score: number;
  signals: string[];
}): ReactElement {
  return (
    <MotionDisplay>
      <p className="font-semibold text-ink">{label}</p>
      <p className="text-sm text-ink-secondary">Score {score}</p>
      <ul className="mt-2 list-disc ps-5 text-sm text-ink-secondary">
        {signals.map((signal) => (
          <li key={signal}>{signal}</li>
        ))}
      </ul>
    </MotionDisplay>
  );
}

function MotionDisplay({ children }: { children: ReactNode }): ReactElement {
  return <article className="rounded-md border border-border bg-surface p-4">{children}</article>;
}