'use client';

import type { ReactElement } from 'react';
import type { QueueJob } from './aim-queue';

export type SkippedQueueJob = QueueJob & { skipReason: string };

export function SkippedJobsDrawer(props: {
  open: boolean;
  jobs: readonly SkippedQueueJob[];
  onClose: () => void;
  onRescue: (jobId: string) => void;
}): ReactElement | null {
  if (!props.open) return null;
  return (
    <aside
      aria-label="Why we skipped these roles"
      className="fixed inset-y-0 end-0 z-40 w-full max-w-md border-s border-border bg-canvas p-4 shadow-lg"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="font-serif text-base font-medium text-ink">Why we skipped</h2>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 text-sm text-ink-secondary"
          onClick={props.onClose}
        >
          Close
        </button>
      </header>
      <p className="mt-2 text-xs text-ink-secondary">
        Grades D and F stay out of triage until you rescue them.
      </p>
      <ul className="mt-4 space-y-3">
        {props.jobs.map((job) => (
          <SkippedJobItem key={job.id} job={job} onRescue={props.onRescue} />
        ))}
      </ul>
    </aside>
  );
}

function SkippedJobItem({ job, onRescue }: { job: SkippedQueueJob; onRescue: (id: string) => void }): ReactElement {
  return (
    <li className="rounded-md border border-border bg-surface p-3">
      <p className="font-medium text-ink">{job.title}</p>
      <p className="text-xs text-ink-tertiary">{job.company}</p>
      <p className="mt-2 text-sm text-ink-secondary">{job.skipReason}</p>
      <button type="button" className="mt-3 rounded-md border border-border bg-surface-subtle px-3 py-1 text-sm text-ink" onClick={() => onRescue(job.id)}>
        Rescue to queue
      </button>
    </li>
  );
}