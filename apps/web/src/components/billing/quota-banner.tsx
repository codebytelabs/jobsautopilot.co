import Link from 'next/link';
import type { ReactElement } from 'react';

export interface QuotaBannerProps {
  remainingTailors: number;
  loopCount: number;
  loopLimit: number;
  planLabel: string;
}

function buildStatusSummary(remainingTailors: number, loopCount: number, loopLimit: number): string {
  const tailorsText =
    remainingTailors > 0
      ? `${remainingTailors} tailored CV runs left this period.`
      : 'Monthly tailor quota reached — existing drafts and exports stay unlocked.';
  const loopsText =
    loopCount < loopLimit
      ? `${loopLimit - loopCount} role loop slots available.`
      : 'All role loop slots active.';
  return `${tailorsText} ${loopsText}`;
}

export function QuotaBanner({
  remainingTailors,
  loopCount,
  loopLimit,
  planLabel,
}: QuotaBannerProps): ReactElement {
  const safeRemaining = Math.max(0, remainingTailors);
  const safeLoops = Math.max(0, loopCount);
  const safeLimit = Math.max(1, loopLimit);
  const summary = buildStatusSummary(safeRemaining, safeLoops, safeLimit);

  return (
    <aside
      role="status"
      aria-label="Plan quota status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-start"
    >
      <div className="min-w-0 space-y-0.5">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink">
          <span>{planLabel}</span>
          <span className="text-ink-tertiary" aria-hidden="true">·</span>
          <span className="tabular-telemetry text-ink-secondary">
            <bdi dir="ltr">{safeRemaining}</bdi> tailors left
          </span>
          <span className="text-ink-tertiary" aria-hidden="true">·</span>
          <span className="tabular-telemetry text-ink-secondary">
            Loops <bdi dir="ltr">{safeLoops}/{safeLimit}</bdi>
          </span>
        </p>
        <p className="text-xs text-ink-secondary">{summary}</p>
      </div>
      <Link
        href="/billing"
        className="inline-flex shrink-0 items-center justify-center rounded-md bg-cobalt-btn px-3.5 py-2 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        Upgrade / Sprint Pass
      </Link>
    </aside>
  );
}
