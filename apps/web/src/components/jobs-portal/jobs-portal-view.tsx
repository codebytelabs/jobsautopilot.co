'use client';

import {
  FIT_GROUP_LABELS,
  groupRankedJobs,
  rankAndGroupJobs,
  type FitGroup,
  type RankedJobEntry,
} from '@ja/core/scoring';
import type { AnswerVault, AppliedApplication, BaseCvProfile, PortalJob } from '@ja/core/types';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import type { CustomJobImportInput } from '../../lib/autopilot/engine-runner';
import { isLiveJob } from '../../lib/autopilot/live-jobs';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import { formatCheckedAtTime, isWithinFreshnessWindow } from '../../lib/jobs/posting-evidence';
import { ConfirmSubmissionDialog } from '../applied/confirm-submission-dialog';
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

const GROUP_ORDER: readonly FitGroup[] = ['target_fit', 'needs_review', 'outside_targets'];

function isOpenRole(job: PortalJob): boolean {
  return job.status !== 'applied' && job.status !== 'skipped';
}

function matchesPortalFilters(entry: RankedJobEntry, filters: PortalFilters): boolean {
  const { job, loop } = entry;
  if (filters.loopId !== 'all' && loop.id !== filters.loopId) return false;
  if (filters.country !== 'all' && job.countryCode !== filters.country) return false;
  if (filters.directOnly && (!job.directAutoApplySupported || job.hasCaptchaOrLoginWall)) return false;
  const hasSponsor = job.posting ? job.posting.sponsorship === 'offered' : job.visaFriendly;
  if (filters.visaOnly && !hasSponsor) return false;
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
  filteredEntries: readonly RankedJobEntry[],
): string {
  if (status === 'loading') return 'Syncing live company boards…';
  if (status === 'error') return 'Live boards unreachable — showing saved roles.';
  const totalOpen = Math.max(allJobs.filter(isOpenRole).length, filteredEntries.filter((e) => isOpenRole(e.job)).length);
  const appliedShown = filteredEntries.filter((e) => e.job.status === 'applied').length;
  const liveCount = Math.max(allJobs.filter(isLiveJob).length, filteredEntries.filter((e) => isLiveJob(e.job)).length);
  const boardPhrase = boardCount > 0 ? ` across ${boardCount} boards` : '';
  const freshnessPhrase = fetchedAt
    ? isWithinFreshnessWindow(fetchedAt)
      ? ` · Live · Checked ${formatCheckedAtTime(fetchedAt)}`
      : ` · Last checked ${formatCheckedAtTime(fetchedAt)}`
    : '';
  const summary = totalOpen === 0 && appliedShown > 0
    ? `${appliedShown} applied · ${liveCount} live-synced${boardPhrase}`
    : `${totalOpen} open, ${liveCount} synced${boardPhrase}`;
  return `${filteredEntries.length} shown (${summary})${freshnessPhrase}`;
}

function PortalHeader({ filteredEntries }: { filteredEntries: readonly RankedJobEntry[] }): ReactElement {
  const { liveJobs, refreshLiveJobs, state } = useAutopilot();
  const statusText = buildHeaderStatusText(liveJobs.status, liveJobs.boardCount, liveJobs.fetchedAt, state.jobs, filteredEntries);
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

function JobsGroupSection(props: {
  groupKey: FitGroup;
  items: readonly RankedJobEntry[];
  applications: readonly AppliedApplication[];
  selectedJobId: string | null;
  liveFetchedAt: string | null;
  onSelect: (jobId: string) => void;
}): ReactElement {
  return (
    <section aria-label={FIT_GROUP_LABELS[props.groupKey]} className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">{FIT_GROUP_LABELS[props.groupKey]}</h2>
        <span className="tabular-telemetry text-[11px] font-medium text-ink-tertiary">{props.items.length}</span>
      </div>
      <div className="space-y-2.5">
        {props.items.map((entry) => (
          <PortalJobCard key={entry.job.id} job={entry.job} applications={props.applications} loopName={entry.loop.name} isSelected={props.selectedJobId === entry.job.id} liveFetchedAt={props.liveFetchedAt} onSelect={props.onSelect} />
        ))}
      </div>
    </section>
  );
}

function JobsSplitPane(props: {
  entries: readonly RankedJobEntry[];
  applications: readonly AppliedApplication[];
  baseCv: BaseCvProfile;
  vault?: AnswerVault | undefined;
  selectedEntry: RankedJobEntry | null;
  liveFetchedAt: string | null;
  onSelect: (jobId: string) => void;
  onPrepare: (jobId: string) => void;
  onRequestConfirm: (jobId: string) => void;
}): ReactElement {
  const grouped = useMemo(() => groupRankedJobs(props.entries), [props.entries]);
  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
      <div aria-label="Matched jobs list" className="min-w-0 space-y-4">
        {GROUP_ORDER.map((groupKey) => (grouped[groupKey].length > 0 ? <JobsGroupSection key={groupKey} groupKey={groupKey} items={grouped[groupKey]} applications={props.applications} selectedJobId={props.selectedEntry?.job.id ?? null} liveFetchedAt={props.liveFetchedAt} onSelect={props.onSelect} /> : null))}
      </div>
      {props.selectedEntry ? <PortalJobInspector baseCv={props.baseCv} loop={props.selectedEntry.loop} job={props.selectedEntry.job} vault={props.vault} applications={props.applications} onPrepare={props.onPrepare} onRequestConfirm={props.onRequestConfirm} /> : null}
    </div>
  );
}

function useJobsPortalState() {
  const { state, isHydrated, liveJobs, prepareApplication, confirmExternalSubmission, importCustomJob } = useAutopilot();
  const [filters, setFilters] = useState<PortalFilters>(DEFAULT_FILTERS);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [confirmApp, setConfirmApp] = useState<AppliedApplication | null>(null);
  const rankedEntries = useMemo(() => rankAndGroupJobs({ baseCv: state.baseCv, loops: state.loops, jobs: state.jobs, explicitLoopId: filters.loopId, vault: state.answerVault }), [state.baseCv, state.loops, state.jobs, filters.loopId, state.answerVault]);
  const filteredEntries = useMemo(() => rankedEntries.filter((entry) => matchesPortalFilters(entry, filters)), [rankedEntries, filters]);
  const selectedEntry = filteredEntries.find((e) => e.job.id === selectedJobId) ?? filteredEntries[0] ?? null;
  return { state, isHydrated, liveJobs, filters, setFilters, setSelectedJobId, isImportOpen, setIsImportOpen, confirmApp, setConfirmApp, filteredEntries, selectedEntry, prepareApplication, confirmExternalSubmission, importCustomJob };
}

export function JobsPortalView(): ReactElement {
  const p = useJobsPortalState();
  if (p.isHydrated && !isWorkspaceConfigured(p.state)) return <WorkspaceOnboardingPrompt surfaceTitle="Jobs Portal" />;
  const handleImport = (input: CustomJobImportInput): void => { const created = p.importCustomJob(input); p.setFilters(DEFAULT_FILTERS); p.setSelectedJobId(created.id); p.setIsImportOpen(false); };
  const handleRequestConfirm = (jobId: string): void => { const app = p.prepareApplication(jobId, '1click_approved'); if (app) p.setConfirmApp(app); };
  const onConfirm = (): void => { if (p.confirmApp) p.confirmExternalSubmission(p.confirmApp.id, { confirmed: true }); p.setConfirmApp(null); };
  return (
    <div className="min-w-0 space-y-4">
      <PortalHeader filteredEntries={p.filteredEntries} />
      <PortalFilterBar filters={p.filters} loops={p.state.loops} resultCount={p.filteredEntries.length} onChange={p.setFilters} onOpenImport={() => p.setIsImportOpen(true)} />
      {p.filteredEntries.length === 0 ? <JobsEmptyState onReset={() => p.setFilters(DEFAULT_FILTERS)} /> : <JobsSplitPane entries={p.filteredEntries} applications={p.state.applications} baseCv={p.state.baseCv} vault={p.state.answerVault} selectedEntry={p.selectedEntry} liveFetchedAt={p.liveJobs.fetchedAt} onSelect={p.setSelectedJobId} onPrepare={(id) => { p.prepareApplication(id, '1click_approved'); }} onRequestConfirm={handleRequestConfirm} />}
      <ImportJobModal isOpen={p.isImportOpen} loops={p.state.loops} onClose={() => p.setIsImportOpen(false)} onImport={handleImport} />
      <ConfirmSubmissionDialog open={Boolean(p.confirmApp)} company={p.confirmApp?.company ?? ''} roleTitle={p.confirmApp?.roleTitle ?? ''} onCancel={() => p.setConfirmApp(null)} onConfirm={onConfirm} />
    </div>
  );
}
