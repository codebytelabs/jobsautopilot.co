import { GradePill } from '@ja/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import type { QueueJob } from './aim-queue';
import { ScoreBreakdownPanel } from './score-breakdown-panel';

export function JobDetailPane(props: {
  job: QueueJob | null;
  rubricOpen: boolean;
}): ReactElement {
  if (!props.job) {
    return (
      <p className="text-sm text-ink-secondary">Select a role in the aim queue to review fit.</p>
    );
  }
  return (
    <article className="rounded-md border border-border bg-surface p-4">
      <p className="text-xs text-ink-tertiary">{props.job.company}</p>
      <h2 className="font-serif text-lg font-medium text-ink">{props.job.title}</h2>
      <div className="mt-3">
        <GradePill grade={props.job.grade} score={props.job.score} />
      </div>
      <p className="mt-3 text-sm text-ink-secondary">{props.job.lever}</p>
      <Link
        href={`/jobs/${props.job.id}`}
        className="mt-4 inline-flex text-sm text-cobalt underline underline-offset-2"
      >
        Open full job record
      </Link>
      <ScoreBreakdownPanel open={props.rubricOpen} score={props.job.score} />
    </article>
  );
}