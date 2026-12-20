'use client';

import type { ApplicationStage, AppliedApplication } from '@ja/core/types';
import { getMatchTone, getStageTone } from '@ja/ui';
import { Eye, Zap } from 'lucide-react';
import type { ReactElement } from 'react';

const STAGE_LABELS: Record<ApplicationStage, string> = {
  needs_1click: 'Needs 1-Click',
  auto_applied: 'Submitted',
  screening: 'Screening',
  interview: 'Interview',
  offer: 'Offer',
  archived: 'Archived',
};

function getStageLabel(app: AppliedApplication): string {
  if (app.stage === 'auto_applied') {
    return app.appliedVia === 'autopilot_24_7' ? 'Submitted' : 'Manually Submitted';
  }
  return STAGE_LABELS[app.stage];
}

function stageToneClass(stage: ApplicationStage): string {
  return getStageTone(stage === 'needs_1click' ? 'needs_1_click' : stage).className;
}

const STAGE_OPTIONS: ReadonlyArray<{ value: ApplicationStage; label: string }> = [
  { value: 'needs_1click', label: 'Needs 1-Click' },
  { value: 'auto_applied', label: 'Submitted' },
  { value: 'screening', label: 'Screening' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'archived', label: 'Archived' },
];

function RowActions({
  app,
  onSelect,
  onApproveJob,
}: {
  app: AppliedApplication;
  onSelect: (id: string) => void;
  onApproveJob: (jobId: string) => void;
}): ReactElement {
  return (
    <div className="inline-flex items-center gap-2">
      {app.stage === 'needs_1click' ? (
        <button type="button" onClick={() => onApproveJob(app.jobId)} className="inline-flex items-center gap-1 rounded-md bg-cobalt-btn px-2.5 py-1 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <Zap className="h-3 w-3" aria-hidden="true" /><span>Approve</span>
        </button>
      ) : null}
      <button type="button" onClick={() => onSelect(app.id)} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong">
        <Eye className="h-3.5 w-3.5" aria-hidden="true" /><span>Inspect</span>
      </button>
    </div>
  );
}

function StageSelectCell({
  app,
  onMoveStage,
}: {
  app: AppliedApplication;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stageToneClass(app.stage)}`}>
        {getStageLabel(app)}
      </span>
      <select aria-label={`Stage for ${app.company}`} value={app.stage} onChange={(e) => onMoveStage(app.id, e.target.value as ApplicationStage)} className="rounded-md border border-border bg-canvas px-2 py-1 text-xs text-ink">
        {STAGE_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
      </select>
    </div>
  );
}

function TableRowItem({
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
    <tr className="border-b border-border last:border-b-0 hover:bg-surface-subtle/70">
      <td className="px-4 py-3 text-start">
        <button type="button" onClick={() => onSelect(app.id)} className="block w-full rounded text-start hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          <div className="font-medium text-ink">{app.company}</div>
          <div className="text-xs text-ink-secondary">{app.roleTitle}</div>
        </button>
      </td>
      <td className="px-4 py-3 text-start text-xs text-ink-secondary">{app.loopName}</td>
      <td className="px-4 py-3 text-start">
        <div className="text-xs text-ink">{app.location}</div>
        <bdi dir="ltr" className="tabular-telemetry text-xs text-ink-tertiary">{app.salaryLabel}</bdi>
      </td>
      <td className="px-4 py-3 text-start">
        <bdi dir="ltr" className={`tabular-telemetry rounded border px-2 py-0.5 text-xs font-semibold ${getMatchTone(app.matchScore).className}`}>{app.matchScore}%</bdi>
      </td>
      <td className="px-4 py-3 text-start text-xs text-ink-secondary">
        <div>{app.atsProvider}</div>
        <bdi dir="ltr" className="tabular-telemetry text-ink-tertiary">{app.appliedAtLabel}</bdi>
      </td>
      <td className="px-4 py-3 text-start"><StageSelectCell app={app} onMoveStage={onMoveStage} /></td>
      <td className="px-4 py-3 text-end"><RowActions app={app} onSelect={onSelect} onApproveJob={onApproveJob} /></td>
    </tr>
  );
}

export function AppliedTable({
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
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-ink-tertiary">
            <th className="px-4 py-3 text-start">Company &amp; Role</th>
            <th className="px-4 py-3 text-start">Role Loop</th>
            <th className="px-4 py-3 text-start">Location &amp; Comp</th>
            <th className="px-4 py-3 text-start">Match</th>
            <th className="px-4 py-3 text-start">ATS / Time</th>
            <th className="px-4 py-3 text-start">Stage</th>
            <th className="px-4 py-3 text-end">Inspect</th>
          </tr>
        </thead>
        <tbody>
          {applications.length === 0 ? (
            <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-tertiary">No matching applications found for the selected filters.</td></tr>
          ) : (
            applications.map((app) => <TableRowItem key={app.id} app={app} onSelect={onSelect} onMoveStage={onMoveStage} onApproveJob={onApproveJob} />)
          )}
        </tbody>
      </table>
    </div>
  );
}
