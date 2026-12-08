import Link from 'next/link';
import type { ReactElement } from 'react';

export interface QuotaBannerProps {
  remainingTailors: number;
  loopCount: number;
  loopLimit: number;
  planLabel: string;
  downloadsRemaining?: number | undefined;
  downloadsLimit?: number | undefined;
  profilesUsed?: number | undefined;
  profilesLimit?: number | undefined;
  trialDaysRemaining?: number | null | undefined;
}

function buildStatusSummary(remainingExports: number, loopCount: number, loopLimit: number): string {
  const exportsText =
    remainingExports > 0
      ? `${remainingExports} watermark-free exports remaining.`
      : 'Free export quota reached — existing drafts and exports stay unlocked (plain text, print & JSON free).';
  const loopsText =
    loopCount < loopLimit
      ? `${loopLimit - loopCount} active loop slot available.`
      : 'Active loop slot in use — swap active loop free anytime.';
  return `${exportsText} ${loopsText}`;
}

function BannerPills(props: {
  planLabel: string;
  safeExports: number;
  downloadsLimit: number;
  safeProfiles: number;
  profilesLimit: number;
  trialDaysRemaining?: number | null | undefined;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink">
      <span>{props.planLabel}</span>
      <span className="tabular-telemetry rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
        <bdi dir="ltr">{props.safeExports}/{props.downloadsLimit}</bdi> free exports left
      </span>
      <span className="tabular-telemetry rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
        Profiles <bdi dir="ltr">{props.safeProfiles}/{props.profilesLimit}</bdi>
      </span>
      {props.trialDaysRemaining !== undefined && props.trialDaysRemaining !== null ? (
        <span className="tabular-telemetry rounded-full border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] text-cobalt">
          Autopilot Trial: <bdi dir="ltr">{props.trialDaysRemaining}d</bdi> left
        </span>
      ) : null}
    </div>
  );
}

export function QuotaBanner(props: QuotaBannerProps): ReactElement {
  const safeExports = Math.max(0, props.downloadsRemaining ?? props.remainingTailors);
  const safeLoops = Math.max(0, props.loopCount);
  const safeLimit = Math.max(1, props.loopLimit);
  const safeProfiles = Math.max(0, props.profilesUsed ?? safeLoops);
  const summary = buildStatusSummary(safeExports, safeLoops, safeLimit);

  return (
    <aside role="status" aria-label="Plan quota status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-start">
      <div className="min-w-0 space-y-1">
        <BannerPills
          planLabel={props.planLabel}
          safeExports={safeExports}
          downloadsLimit={props.downloadsLimit ?? 3}
          safeProfiles={safeProfiles}
          profilesLimit={props.profilesLimit ?? 2}
          trialDaysRemaining={props.trialDaysRemaining}
        />
        <p className="text-xs text-ink-secondary">{summary}</p>
      </div>
      <Link href="/billing" className="inline-flex shrink-0 items-center justify-center rounded-md bg-cobalt-btn px-3.5 py-2 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        Upgrade / Sprint Pass
      </Link>
    </aside>
  );
}
