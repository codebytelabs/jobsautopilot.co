'use client';

import type { ReactElement } from 'react';

export interface ExportBarProps {
  atsParseScore: number;
  exportReady: boolean;
}

export function ExportBar({ atsParseScore, exportReady }: ExportBarProps): ReactElement {
  return (
    <footer
      aria-label="Export controls"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3"
    >
      <p className="text-sm text-ink-secondary">
        ATS parse score{' '}
        <span className="tabular-telemetry font-mono text-ink">{atsParseScore.toFixed(1)}%</span>.
        You review every claim before you apply.
      </p>
      <span
        role="note"
        aria-label="EU AI Act Article 50 disclosure"
        className="rounded-md border border-border px-2 py-1 text-xs font-medium text-ink-secondary"
      >
        AI-assisted draft
      </span>
      <button
        type="button"
        disabled={!exportReady}
        className="min-h-11 rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        Export preview
      </button>
    </footer>
  );
}