'use client';

import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import type { CustomJobImportInput } from '../../lib/autopilot/engine-runner';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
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

function isOpenRole(job: PortalJob): boolean {
  return job.status !== 'applied' && job.status !== 'skipped';
}

function resolveJobLoop(
  job: PortalJob,
  loopFilterId: string,
  loopById: ReadonlyMap<string, ProfileLoop>,
  defaultActiveLoop: ProfileLoop | undefined,
): ProfileLoop | undefined {
  if (loopFilterId !== 'all') return loopById.get(loopFilterId) ?? defaultActiveLoop;
  const matched = loopById.get(job.matchedLoopId);
  if (matched && matched.isActive) return matched;
  return defaultActiveLoop ?? matched;
}

function scorePortalJobs(
  jobs: readonly PortalJob[],
  baseCv: BaseCvProfile,
  loops: readonly ProfileLoop[],
  loopFilterId: string,
): PortalJob[] {
  const loopById = new Map(loops.map((loop) => [loop.id, loop]));
  const defaultActiveLoop = loops.find((loop) => loop.isActive) ?? loops[0];
  if (!defaultActiveLoop) return [...jobs];
  return jobs.map((job) => {
    const targetLoop = resolveJobLoop(job, loopFilterId, loopById, defaultActiveLoop);
    if (!targetLoop) return job;
    const match = scoreJobAgainstLoop(baseCv, targetLoop, job);
    return { ...job, matchScore: match.score, matchReasons: match.reasons };
  });
}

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

function buildHeaderStatusText(
  status: string,
  boardCount: number,
  fetchedAt: string | null,
  allJobs: readonly PortalJob[],
  filteredJobs: readonly PortalJob[],
): string {
  if (status === 'loading') return 'Syncing live company boards…';
  if (status === 'error') return 'Live boards unreachable — showing curated roles.';
  const totalOpen = Math.max(allJobs.filter(isOpenRole).length, filteredJobs.filter(isOpenRole).length);
  const appliedShown = filteredJobs.filter((job) => job.status === 'applied').length;
  const liveCount = Math.max(allJobs.filter(isLiveJob).length, filteredJobs.filter(isLiveJob).length);
  const boardPhrase = boardCount > 0 ? ` across ${boardCount} boards` : '';
  const stamp = fetchedAt ? ` · ${new Date(fetchedAt).toLocaleTimeString()}` : '';
  const summary = totalOpen === 0 && appliedShown > 0
    ? `${appliedShown} applied · ${liveCount} live-synced${boardPhrase}`
    : `${totalOpen} open, ${liveCount} live${boardPhrase}`;
  return `${filteredJobs.length} shown (${summary})${stamp}`;
}

function PortalHeader({ filteredJobs }: { filteredJobs: readonly PortalJob[] }): ReactElement {
  const { liveJobs, refreshLiveJobs, state } = useAutopilot();
  const statusText = buildHeaderStatusText(liveJobs.status, liveJobs.boardCount, liveJobs.fetchedAt, state.jobs, filteredJobs);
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
  loopFilterId,
  baseCv,
  selectedJob,
  onSelect,
  onApply,
}: {
  jobs: readonly PortalJob[];
  loops: readonly ProfileLoop[];
  loopFilterId: string;
  baseCv: BaseCvProfile;
  selectedJob: PortalJob | null;
  onSelect: (jobId: string) => void;
  onApply: (jobId: string) => void;
}): ReactElement {
  const loopById = useMemo(() => new Map(loops.map((loop) => [loop.id, loop])), [loops]);
  const defaultActiveLoop = useMemo(() => loops.find((loop) => loop.isActive) ?? loops[0], [loops]);
  const activeLoop = selectedJob ? resolveJobLoop(selectedJob, loopFilterId, loopById, defaultActiveLoop) : defaultActiveLoop;

  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
      <section aria-label="Matched jobs list" className="min-w-0 space-y-2.5">
        {jobs.map((job) => (
          <PortalJobCard
            key={job.id}
            job={job}
            loopName={resolveJobLoop(job, loopFilterId, loopById, defaultActiveLoop)?.name ?? 'Active Loop'}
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

  const scoredJobs = useMemo(
    () => scorePortalJobs(state.jobs, state.baseCv, state.loops, filters.loopId),
    [state.jobs, state.baseCv, state.loops, filters.loopId],
  );
  const filteredJobs = useMemo(() => scoredJobs.filter((job) => matchesPortalFilters(job, filters)), [scoredJobs, filters]);
  const selectedJob = filteredJobs.find((job) => job.id === selectedJobId) ?? filteredJobs[0] ?? null;
  if (isHydrated && !isWorkspaceConfigured(state)) return <WorkspaceOnboardingPrompt surfaceTitle="Jobs Portal" />;

  function handleImport(input: CustomJobImportInput): void {
    const created = importCustomJob(input);
    setFilters(DEFAULT_FILTERS);
    setSelectedJobId(created.id);
    setIsImportOpen(false);
  }

  return (
    <div className="min-w-0 space-y-4">
      <PortalHeader filteredJobs={filteredJobs} />
      <PortalFilterBar filters={filters} loops={state.loops} resultCount={filteredJobs.length} onChange={setFilters} onOpenImport={() => setIsImportOpen(true)} />
      {filteredJobs.length === 0 ? (
        <JobsEmptyState onReset={() => setFilters(DEFAULT_FILTERS)} />
      ) : (
        <JobsSplitPane jobs={filteredJobs} loops={state.loops} loopFilterId={filters.loopId} baseCv={state.baseCv} selectedJob={selectedJob} onSelect={setSelectedJobId} onApply={(id) => applyOrApproveJob(id, '1click_approved')} />
      )}
      <ImportJobModal isOpen={isImportOpen} loops={state.loops} onClose={() => setIsImportOpen(false)} onImport={handleImport} />
    </div>
  );
}
