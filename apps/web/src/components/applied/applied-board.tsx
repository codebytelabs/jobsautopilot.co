'use client';

import type { ApplicationStage, AppliedApplication } from '@ja/core/types';
import { getMatchTone, getStageTone } from '@ja/ui';
import { Eye } from 'lucide-react';
import type { ReactElement } from 'react';
import { POST_SUBMISSION_STAGES } from '../../lib/autopilot/submission-mutations';
import { getSubmissionLabel, isConfirmedSelfReported } from '../../lib/autopilot/submission-state';

interface StageColumnDef {
  stage: ApplicationStage;
  label: string;
}

const BOARD_COLUMNS: readonly StageColumnDef[] = [
  { stage: 'needs_1click', label: 'Packet prepared' },
  { stage: 'auto_applied', label: 'Submitted' },
  { stage: 'screening', label: 'Screening' },
  { stage: 'interview', label: 'Interview' },
  { stage: 'offer', label: 'Offer' },
];

function stageToneClass(stage: ApplicationStage): string {
  return getStageTone(stage === 'needs_1click' ? 'needs_1_click' : stage).className;
}

function isFollowUpRecommended(app: AppliedApplication): boolean {
  if (app.stage !== 'auto_applied' && app.stage !== 'screening') return false;
  const label = app.appliedAtLabel.toLowerCase();
  if (label.includes('just now') || label === 'today') return false;
  if (/\d+m ago/.test(label)) {
    const minutes = Number.parseInt(label, 10);
    if (Number.isFinite(minutes) && minutes < 60) return app.stage === 'screening';
  }
  return true;
}

const STAGE_OPTIONS: ReadonlyArray<{ value: ApplicationStage; label: string }> = [
  { value: 'needs_1click', label: 'Packet prepared' },
  { value: 'auto_applied', label: 'Submitted' },
  { value: 'screening', label: 'Screening' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'archived', label: 'Archived' },
];

function submissionBadgeTone(app: AppliedApplication): string {
  return isConfirmedSelfReported(app)
    ? 'border-emerald/30 bg-emerald-tint text-emerald'
    : 'border-amber/30 bg-amber-tint text-amber';
}

function BoardCardActions({
  app,
  onMoveStage,
  onApproveJob,
}: {
  app: AppliedApplication;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onApproveJob: (jobId: string) => void;
}): ReactElement {
  const confirmed = isConfirmedSelfReported(app);
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-2.5">
      <div className="flex items-center justify-between gap-2">
        <bdi dir="ltr" className="tabular-telemetry text-xs text-ink-tertiary">{app.appliedAtLabel}</bdi>
        <select aria-label={`Move ${app.company} stage`} value={app.stage} onChange={(e) => onMoveStage(app.id, e.target.value as ApplicationStage)} className="rounded-md border border-border bg-canvas px-2 py-1 text-xs text-ink-secondary">
          {STAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={POST_SUBMISSION_STAGES.has(opt.value) && !confirmed}>{opt.label}</option>
          ))}
        </select>
      </div>
      {!confirmed ? (
        <p className="text-[11px] text-ink-tertiary">Confirm submission first</p>
      ) : null}
      {app.stage === 'needs_1click' ? (
        <button type="button" onClick={() => onApproveJob(app.jobId)} className="inline-flex min-h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-2.5 py-1.5 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" /><span>Review application</span>
        </button>
      ) : null}
    </div>
  );
}

function BoardCard({
  app,
  onSelect,
  onMoveStage,
  onApproveJob,
}: {
  app: AppliedApplication;
  onSelect: (id: string) => void;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onApproveJob: (jobId: string) => void;
}): ReactElement {
  return (
    <article className="rounded-xl border border-border bg-surface p-3.5 transition-colors hover:border-border-strong">
      <button type="button" onClick={() => onSelect(app.id)} className="w-full text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-ink">{app.company}</span>
          <bdi dir="ltr" className={`tabular-telemetry shrink-0 rounded border px-1.5 py-0.5 text-xs font-semibold ${getMatchTone(app.matchScore).className}`}>{app.matchScore}%</bdi>
        </div>
        <p className="mt-1 line-clamp-2 text-sm font-medium text-ink">{app.roleTitle}</p>
        <p className="mt-1 truncate text-xs text-ink-tertiary">{app.loopName}</p>
        <span className={`mt-2 me-1.5 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${submissionBadgeTone(app)}`}>
          {getSubmissionLabel(app)}
        </span>
        {isFollowUpRecommended(app) ? (
          <span className="mt-2 inline-flex rounded-full border border-amber/30 bg-amber-tint px-2 py-0.5 text-[11px] font-semibold text-amber">
            Follow up recommended
          </span>
        ) : null}
      </button>
      <BoardCardActions app={app} onMoveStage={onMoveStage} onApproveJob={onApproveJob} />
    </article>
  );
}

function BoardColumn({
  col,
  items,
  onSelect,
  onMoveStage,
  onApproveJob,
}: {
  col: StageColumnDef;
  items: readonly AppliedApplication[];
  onSelect: (id: string) => void;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onApproveJob: (jobId: string) => void;
}): ReactElement {
  return (
    <section aria-label={col.label} className="flex flex-col rounded-xl border border-border bg-surface-subtle p-3">
      <header className="mb-3 flex items-center justify-between gap-2">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${stageToneClass(col.stage)}`}>{col.label}</span>
        <bdi dir="ltr" className="tabular-telemetry text-xs font-medium text-ink-tertiary">{items.length}</bdi>
      </header>
      <div className="space-y-2.5">
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-ink-tertiary">No applications in {col.label}</p>
        ) : (
          items.map((app) => <BoardCard key={app.id} app={app} onSelect={onSelect} onMoveStage={onMoveStage} onApproveJob={onApproveJob} />)
        )}
      </div>
    </section>
  );
}

export function AppliedBoard({
  applications,
  onSelect,
  onMoveStage,
  onApproveJob,
}: {
  applications: readonly AppliedApplication[];
  onSelect: (id: string) => void;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onApproveJob: (jobId: string) => void;
}): ReactElement {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
      {BOARD_COLUMNS.map((col) => (
        <BoardColumn key={col.stage} col={col} items={applications.filter((app) => app.stage === col.stage)} onSelect={onSelect} onMoveStage={onMoveStage} onApproveJob={onApproveJob} />
      ))}
    </div>
  );
}
