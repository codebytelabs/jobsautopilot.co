'use client';

import type { ApplicationStage, ProfileLoop } from '@ja/core/types';
import { LayoutGrid, Search, Table2 } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isWorkspaceConfigured } from '../../lib/autopilot/seed-state';
import { POST_SUBMISSION_STAGES } from '../../lib/autopilot/submission-mutations';
import { isConfirmedSelfReported } from '../../lib/autopilot/submission-state';
import { WorkspaceOnboardingPrompt } from '../shell/workspace-onboarding-prompt';
import { ApplicationDrawer } from './application-drawer';
import { AppliedBoard } from './applied-board';
import { AppliedTable } from './applied-table';
import { ConfirmSubmissionDialog } from './confirm-submission-dialog';

type ViewMode = 'board' | 'table';

function AppliedHeader({
  totalCount,
  viewMode,
  onChangeView,
}: {
  totalCount: number;
  viewMode: ViewMode;
  onChangeView: (mode: ViewMode) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Applied</h1>
          <bdi dir="ltr" className="tabular-telemetry rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">{totalCount} tracked</bdi>
        </div>
        <p className="mt-1 text-sm text-ink-secondary">Click any application to inspect the exact re-stitched CV, screening answers, and interview prep.</p>
      </div>
      <div className="inline-flex rounded-lg border border-border bg-surface p-1">
        <button type="button" onClick={() => onChangeView('board')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === 'board' ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink'}`}>
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /><span>Pipeline Board</span>
        </button>
        <button type="button" onClick={() => onChangeView('table')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === 'table' ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink'}`}>
          <Table2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Table</span>
        </button>
      </div>
    </div>
  );
}

function AppliedFilters({
  loops,
  selectedLoopId,
  searchQuery,
  onSelectLoop,
  onSearchChange,
}: {
  loops: readonly ProfileLoop[];
  selectedLoopId: string;
  searchQuery: string;
  onSelectLoop: (id: string) => void;
  onSearchChange: (q: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onSelectLoop('all')} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${selectedLoopId === 'all' ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
          All Loops
        </button>
        {loops.map((loop) => (
          <button key={loop.id} type="button" onClick={() => onSelectLoop(loop.id)} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${selectedLoopId === loop.id ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface text-ink-secondary hover:text-ink'}`}>
            {loop.name}
          </button>
        ))}
      </div>
      <label className="relative block w-full sm:w-64">
        <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-3.5 w-3.5 text-ink-tertiary" aria-hidden="true" />
        <input type="search" value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search company or role..." aria-label="Search applied jobs" className="w-full rounded-lg border border-border bg-surface py-1.5 pe-3 ps-8 text-sm text-ink placeholder:text-ink-tertiary" />
      </label>
    </div>
  );
}

export function AppliedView(): ReactElement {
  const { state, isHydrated, moveApplicationStage, confirmExternalSubmission } = useAutopilot();
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [selectedLoopId, setSelectedLoopId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [confirmAppId, setConfirmAppId] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return state.applications.filter((app) => {
      if (selectedLoopId !== 'all' && app.loopId !== selectedLoopId) return false;
      return !query || app.company.toLowerCase().includes(query) || app.roleTitle.toLowerCase().includes(query);
    });
  }, [state.applications, selectedLoopId, searchQuery]);
  const selectedApp = state.applications.find((app) => app.id === selectedAppId) ?? null;
  const confirmApp = state.applications.find((app) => app.id === confirmAppId) ?? null;
  const handleReviewJob = (jobId: string): void => {
    const app = state.applications.find((item) => item.jobId === jobId);
    if (app) setConfirmAppId(app.id);
  };
  const handleMoveStage = (applicationId: string, stage: ApplicationStage): void => {
    const app = state.applications.find((item) => item.id === applicationId);
    if (!app || (POST_SUBMISSION_STAGES.has(stage) && !isConfirmedSelfReported(app))) return;
    moveApplicationStage(applicationId, stage);
  };
  const onConfirm = (): void => { if (confirmApp) confirmExternalSubmission(confirmApp.id, { confirmed: true }); setConfirmAppId(null); };
  if (isHydrated && !isWorkspaceConfigured(state)) return <WorkspaceOnboardingPrompt surfaceTitle="Applied Pipeline" />;
  return (
    <div className="space-y-5">
      <AppliedHeader totalCount={filtered.length} viewMode={viewMode} onChangeView={setViewMode} />
      <AppliedFilters loops={state.loops} selectedLoopId={selectedLoopId} searchQuery={searchQuery} onSelectLoop={setSelectedLoopId} onSearchChange={setSearchQuery} />
      {viewMode === 'board'
        ? <AppliedBoard applications={filtered} onSelect={setSelectedAppId} onMoveStage={handleMoveStage} onApproveJob={handleReviewJob} />
        : <AppliedTable applications={filtered} onSelect={setSelectedAppId} onMoveStage={handleMoveStage} onApproveJob={handleReviewJob} />}
      <ApplicationDrawer app={selectedApp} onClose={() => setSelectedAppId(null)} />
      <ConfirmSubmissionDialog open={Boolean(confirmApp)} company={confirmApp?.company ?? ''} roleTitle={confirmApp?.roleTitle ?? ''} onCancel={() => setConfirmAppId(null)} onConfirm={onConfirm} />
    </div>
  );
}
