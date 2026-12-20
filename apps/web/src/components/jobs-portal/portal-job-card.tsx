'use client';

import type { AppliedApplication, PortalJob } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import type { ReactElement } from 'react';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { getJobLifecycleLabel } from '../../lib/autopilot/submission-state';
import { formatCheckedAtTime, isWithinFreshnessWindow } from '../../lib/jobs/posting-evidence';

interface PortalJobCardProps {
  job: PortalJob;
  applications?: readonly AppliedApplication[];
  loopName: string;
  isSelected: boolean;
  onSelect: (jobId: string) => void;
  liveFetchedAt?: string | null;
}

function isPastedJob(job: PortalJob): boolean {
  if (job.posting?.sourceKind === 'pasted') return true;
  if (job.posting?.sourceKind === 'official_ats' || job.posting?.sourceKind === 'aggregator') return false;
  return job.id.startsWith('job-custom-');
}

function resolveFreshnessBadge(job: PortalJob, liveFetchedAt: string | null | undefined): { label: string; className: string } {
  if (isPastedJob(job)) {
    return { label: 'Pasted job · Not verified', className: 'bg-amber-tint text-amber' };
  }
  const sourceKind = job.posting?.sourceKind;
  const isFeedJob = isLiveJob(job) || sourceKind === 'official_ats' || sourceKind === 'aggregator';
  if (!isFeedJob) {
    return { label: 'Sample', className: 'bg-surface-subtle text-ink-tertiary' };
  }
  const checkedAt = job.posting?.checkedAt ?? liveFetchedAt ?? null;
  if (isWithinFreshnessWindow(checkedAt)) {
    return { label: 'Live', className: 'bg-emerald-tint text-emerald' };
  }
  if (checkedAt) {
    return { label: `Last checked ${formatCheckedAtTime(checkedAt)}`, className: 'bg-surface-subtle text-ink-secondary' };
  }
  return { label: 'Unverified listing', className: 'bg-surface-subtle text-ink-tertiary' };
}

function ApplyCapabilityBadge({ job, applications }: { job: PortalJob; applications: readonly AppliedApplication[] }): ReactElement {
  const lifecycle = getJobLifecycleLabel(job, applications);
  if (lifecycle === 'Submitted by you') {
    return <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">Submitted by you</span>;
  }
  if (lifecycle === 'Submission unverified') {
    return <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">Submission unverified</span>;
  }
  if (lifecycle === 'Packet prepared') {
    return <span className="rounded bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt">Packet prepared</span>;
  }
  return <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">Finish on official page</span>;
}

function SponsorshipBadge({ job }: { job: PortalJob }): ReactElement | null {
  if (isPastedJob(job)) return null;
  if (job.posting) {
    if (job.posting.sponsorship === 'offered') {
      return <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">✓ Sponsorship offered</span>;
    }
    if (job.posting.sponsorship === 'not_offered') {
      return <span className="rounded bg-crimson-tint px-2 py-0.5 text-[11px] font-medium text-crimson">No sponsorship</span>;
    }
    return null;
  }
  return job.visaFriendly ? (
    <span className="rounded bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">✓ Visa Friendly</span>
  ) : null;
}

function CardBadgesRow({
  job,
  applications,
  loopName,
  liveFetchedAt,
}: {
  job: PortalJob;
  applications: readonly AppliedApplication[];
  loopName: string;
  liveFetchedAt: string | null | undefined;
}): ReactElement {
  const freshness = resolveFreshnessBadge(job, liveFetchedAt);
  const showVerifiedActive =
    !isPastedJob(job) &&
    job.posting?.publication === 'listed' &&
    isWithinFreshnessWindow(job.posting.checkedAt ?? liveFetchedAt ?? null);
  const hasLimitedEvidence = job.requiredSkills.length === 0;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span className="rounded bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt">{loopName}</span>
      <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${freshness.className}`}>{freshness.label}</span>
      <ApplyCapabilityBadge job={job} applications={applications} />
      {hasLimitedEvidence ? (
        <span className="rounded bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">Limited evidence</span>
      ) : null}
      {showVerifiedActive ? (
        <span className="rounded border border-border bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
          ✓ Verified Active
        </span>
      ) : null}
      <SponsorshipBadge job={job} />
    </div>
  );
}

function CardTitleRow({ job }: { job: PortalJob }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-ink-secondary">{job.company}</p>
        <h3 className="mt-0.5 truncate font-sans text-sm font-semibold tracking-tight text-ink">{job.title}</h3>
      </div>
      <span className={`tabular-telemetry shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${getMatchTone(job.matchScore).className}`}>
        <bdi dir="ltr">{job.matchScore}%</bdi>
      </span>
    </div>
  );
}

function formatCardLocation(job: PortalJob): string {
  const raw = job.location.trim();
  if (raw && raw !== 'Location not specified') return raw;
  const code = job.posting?.countryCodes[0];
  if (!code) return raw || 'Location not specified';
  let label = code;
  try {
    label = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    label = code;
  }
  const mode = job.posting?.workMode;
  return mode && mode !== 'unknown' ? `${label} (${mode[0]!.toUpperCase()}${mode.slice(1)})` : label;
}

export function PortalJobCard({
  job,
  applications = [],
  loopName,
  isSelected,
  onSelect,
  liveFetchedAt,
}: PortalJobCardProps): ReactElement {
  const containerClass = isSelected
    ? 'w-full min-w-0 overflow-hidden rounded-lg border border-cobalt bg-cobalt-tint/35 p-3.5 text-start transition-colors'
    : 'w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface p-3.5 text-start transition-colors hover:border-border-strong hover:bg-surface-subtle';
  const salaryText = job.posting?.salary?.source === 'user_pasted' && !job.salaryLabel.includes('From pasted description')
    ? `${job.salaryLabel || 'Salary'} · From pasted description`
    : job.salaryLabel || 'Not listed';
  return (
    <button type="button" onClick={() => onSelect(job.id)} aria-pressed={isSelected} className={containerClass}>
      <CardTitleRow job={job} />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
        <span>{formatCardLocation(job)}</span>
        <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{salaryText}</bdi>
        <bdi dir="ltr" className="tabular-telemetry text-ink-tertiary">{job.postedAgo}</bdi>
      </div>
      <CardBadgesRow job={job} applications={applications} loopName={loopName} liveFetchedAt={liveFetchedAt} />
    </button>
  );
}
