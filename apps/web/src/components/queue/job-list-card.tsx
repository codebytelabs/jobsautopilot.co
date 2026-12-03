import type { ReactElement } from 'react';
import type { QueueJob } from './aim-queue';

export function JobListCard(props: {
  job: QueueJob;
  selected: boolean;
  onSelect: (jobId: string) => void;
}): ReactElement {
  return (
    <button
      type="button"
      aria-current={props.selected ? 'true' : undefined}
      className={[
        'block w-full rounded-md border px-3 py-2 text-start',
        props.selected
          ? 'border-cobalt bg-surface-subtle'
          : 'border-border bg-surface hover:bg-surface-subtle',
      ].join(' ')}
      onClick={() => props.onSelect(props.job.id)}
    >
      <p className="text-xs text-ink-tertiary">{props.job.company}</p>
      <p className="font-medium text-ink">{props.job.title}</p>
      <p className="text-xs text-ink-secondary">
        Grade {props.job.grade} · {props.job.score}
      </p>
    </button>
  );
}