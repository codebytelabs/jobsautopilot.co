'use client';

import type { PortalJob } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import type { ReactElement } from 'react';
import { isLiveJob } from '../../lib/autopilot/live-jobs';

interface PortalJobCardProps {
  job: PortalJob;
  loopName: string;
  isSelected: boolean;
  onSelect: (jobId: string) => void;
}

function ApplyCapabilityBadge({ job }: { job: PortalJob }): ReactElement {
  if (job.status === 'applied') {
    return (
      <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">
        ✓ Applied
      </span>
    );
  }
  if (job.directAutoApplySupported && !job.hasCaptchaOrLoginWall) {
    return (
      <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">
        Auto-Apply Ready
      </span>
    );
  }
  return (
    <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">
      {isLiveJob(job) ? 'Finish on official page' : 'Portal 1-Click'}
    </span>
  );
}

function CardBadgesRow({ job, loopName }: { job: PortalJob; loopName: string }): ReactElement {
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span className="rounded bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt">
        {loopName}
      </span>
      {isLiveJob(job) ? (
        <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">Live</span>
      ) : (
        <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-tertiary">Sample</span>
      )}
      <ApplyCapabilityBadge job={job} />
      {job.verifiedActive ? (
        <span className="rounded border border-border bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
          ✓ Verified Active
        </span>
      ) : null}
      {job.visaFriendly ? (
        <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">
          ✓ Visa Friendly
        </span>
      ) : null}
    </div>
  );
}

function CardTitleRow({ job }: { job: PortalJob }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-ink-secondary">{job.company}</p>
        <h2 className="mt-0.5 truncate font-sans text-sm font-semibold tracking-tight text-ink">
          {job.title}
        </h2>
      </div>
      <span className={`tabular-telemetry shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${getMatchTone(job.matchScore).className}`}>
        <bdi dir="ltr">{job.matchScore}%</bdi>
      </span>
    </div>
  );
}

export function PortalJobCard({
  job,
  loopName,
  isSelected,
  onSelect,
}: PortalJobCardProps): ReactElement {
  const containerClass = isSelected
    ? 'w-full min-w-0 overflow-hidden rounded-lg border border-cobalt bg-cobalt-tint/35 p-3.5 text-start transition-colors'
    : 'w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface p-3.5 text-start transition-colors hover:border-border-strong hover:bg-surface-subtle';

  return (
    <button
      type="button"
      onClick={() => onSelect(job.id)}
      aria-pressed={isSelected}
      className={containerClass}
    >
      <CardTitleRow job={job} />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
        <span>{job.location}</span>
        <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">
          {job.salaryLabel}
        </bdi>
        <bdi dir="ltr" className="tabular-telemetry text-ink-tertiary">
          {job.postedAgo}
        </bdi>
      </div>
      <CardBadgesRow job={job} loopName={loopName} />
    </button>
  );
}
