'use client';

import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import type { CustomJobImportInput } from '../../lib/autopilot/engine-runner';
import { WorkspaceOnboardingPrompt } from '../shell/workspace-onboarding-prompt';
import { ImportJobModal } from './import-job-modal';
import { PortalFilterBar, type PortalFilters } from './portal-filter-bar';
import { PortalJobCard } from './portal-job-card';
import { PortalJobInspector } from './portal-job-inspector';

const DEFAULT_FILTERS: PortalFilters = {
  query: '',
  loopId: 'all',
  country: 'all',
  directOnly: false,
  visaOnly: false,
  source: 'all',
};

function matchesPortalFilters(job: PortalJob, filters: PortalFilters): boolean {
  if (filters.loopId !== 'all' && job.matchedLoopId !== filters.loopId) return false;
  if (filters.country !== 'all' && job.countryCode !== filters.country) return false;
  if (filters.directOnly && (!job.directAutoApplySupported || job.hasCaptchaOrLoginWall)) return false;
  if (filters.visaOnly && !job.visaFriendly) return false;
  if (filters.source !== 'all' && (filters.source === 'live') !== isLiveJob(job)) return false;
  const q = filters.query.trim().toLowerCase();
  if (q.length === 0) return true;
  const haystack = `${job.title} ${job.company} ${job.location} ${job.requiredSkills.join(' ')}`.toLowerCase();
  return haystack.includes(q);
}

function JobsEmptyState({ onReset }: { onReset: () => void }): ReactElement {
  return (
    <div className="rounded-lg border border-border bg-surface p-8 text-center">
      <p className="text-sm font-medium text-ink">No roles match those filters right now.</p>
      <p className="mt-1 text-xs text-ink-secondary">
        Clear a region or skill filter, or paste a career URL to score a custom role.
      </p>
      <button type="button" onClick={onReset} className="mt-4 rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
        Reset Filters
      </button>
    </div>
  );
}

function PortalHeader({ filteredCount }: { filteredCount: number }): ReactElement {
  const { liveJobs, refreshLiveJobs, state } = useAutopilot();
  const totalOpen = state.jobs.filter((job) => job.status !== 'applied' && job.status !== 'skipped').length;
  const liveCount = state.jobs.filter(isLiveJob).length;
  const stamp = liveJobs.fetchedAt ? new Date(liveJobs.fetchedAt).toLocaleTimeString() : null;
  const statusText =
    liveJobs.status === 'loading' ? 'Syncing live company boards…'
    : liveJobs.status === 'error' ? 'Live boards unreachable — showing curated roles.'
    : `${filteredCount} shown (${totalOpen} open, ${liveCount} live across ${liveJobs.boardCount} boards)${stamp ? ` · ${stamp}` : ''}`;
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <h1 className="font-sans text-xl font-semibold tracking-tight text-ink">Jobs Portal</h1>
        <p className="mt-1 text-sm text-ink-secondary">{statusText}</p>
      </div>
      <button
        type="button"
        onClick={() => void refreshLiveJobs()}
        disabled={liveJobs.status === 'loading'}
        className="rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong disabled:opacity-50"
      >
        Refresh live roles
      </button>
    </header>
  );
}

function JobsSplitPane({
  jobs,
  loops,
  baseCv,
  selectedJob,
  onSelect,
  onApply,
}: {
  jobs: readonly PortalJob[];
  loops: readonly ProfileLoop[];
  baseCv: BaseCvProfile;
  selectedJob: PortalJob | null;
  onSelect: (jobId: string) => void;
  onApply: (jobId: string) => void;
}): ReactElement {
  const loopById = useMemo(() => new Map(loops.map((loop) => [loop.id, loop])), [loops]);
  const activeLoop = selectedJob ? (loopById.get(selectedJob.matchedLoopId) ?? loops[0]) : loops[0];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
      <section aria-label="Matched jobs list" className="space-y-2.5">
        {jobs.map((job) => (
          <PortalJobCard
            key={job.id}
            job={job}
            loopName={loopById.get(job.matchedLoopId)?.name ?? 'Active Loop'}
            isSelected={selectedJob?.id === job.id}
            onSelect={onSelect}
          />
        ))}
      </section>
      {selectedJob && activeLoop ? (
        <PortalJobInspector baseCv={baseCv} loop={activeLoop} job={selectedJob} onApply={onApply} />
      ) : null}
    </div>
  );
}

export function JobsPortalView(): ReactElement {
  const { state, isHydrated, applyOrApproveJob, importCustomJob } = useAutopilot();
  const [filters, setFilters] = useState<PortalFilters>(DEFAULT_FILTERS);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const filteredJobs = useMemo(
    () => state.jobs.filter((job) => matchesPortalFilters(job, filters)),
    [state.jobs, filters],
  );
  const selectedJob = filteredJobs.find((job) => job.id === selectedJobId) ?? filteredJobs[0] ?? null;
  if (isHydrated && !isWorkspaceConfigured(state)) {
    return <WorkspaceOnboardingPrompt surfaceTitle="Jobs Portal" />;
  }

  function handleImport(input: CustomJobImportInput): void {
    const created = importCustomJob(input);
    setFilters(DEFAULT_FILTERS);
    setSelectedJobId(created.id);
    setIsImportOpen(false);
  }

  return (
    <div className="space-y-4">
      <PortalHeader filteredCount={filteredJobs.length} />
      <PortalFilterBar filters={filters} loops={state.loops} resultCount={filteredJobs.length} onChange={setFilters} onOpenImport={() => setIsImportOpen(true)} />
      {filteredJobs.length === 0 ? (
        <JobsEmptyState onReset={() => setFilters(DEFAULT_FILTERS)} />
      ) : (
        <JobsSplitPane
          jobs={filteredJobs}
          loops={state.loops}
          baseCv={state.baseCv}
          selectedJob={selectedJob}
          onSelect={setSelectedJobId}
          onApply={(jobId) => applyOrApproveJob(jobId, '1click_approved')}
        />
      )}
      <ImportJobModal isOpen={isImportOpen} loops={state.loops} onClose={() => setIsImportOpen(false)} onImport={handleImport} />
    </div>
  );
}
