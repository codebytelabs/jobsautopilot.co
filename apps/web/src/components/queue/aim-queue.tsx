'use client';

import { GradePill } from '@ja/ui';
import { useState, type ReactElement } from 'react';
import { resolveQueueKeyboard, type QueueCommand } from './queue-keys';

export interface QueueJob {
  id: string;
  title: string;
  company: string;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  score: number;
  lever: string;
  skipReason?: string;
}

export function AimQueue(props: {
  jobs: readonly QueueJob[];
  shortcutsEnabled: boolean;
  onCommand: (jobId: string, command: QueueCommand) => void;
}): ReactElement {
  const [index, setIndex] = useState(0);
  const [rubricOpen, setRubricOpen] = useState(false);
  const job = props.jobs[index];
  if (!job) return <p>No roles in the aim queue.</p>;
  return (
    <section
      aria-label="Aim queue"
      tabIndex={0}
      onKeyDown={(event) => onQueueKey(event, job.id, props, setIndex, setRubricOpen)}
    >
      <h1>Aim queue</h1>
      <p>{job.company}</p>
      <h2>{job.title}</h2>
      <GradePill grade={job.grade} score={job.score} />
      <p>{job.lever}</p>
      {rubricOpen ? <p>10-dimension rubric is open.</p> : null}
    </section>
  );
}

function onQueueKey(
  event: { key: string; target: EventTarget | null; preventDefault: () => void },
  jobId: string,
  props: {
    jobs: readonly QueueJob[];
    shortcutsEnabled: boolean;
    onCommand: (jobId: string, command: QueueCommand) => void;
  },
  setIndex: (value: number | ((current: number) => number)) => void,
  setRubricOpen: (value: boolean | ((current: boolean) => boolean)) => void,
): void {
  const command = resolveQueueKeyboard(event, props.shortcutsEnabled);
  if (!command) return;
  event.preventDefault();
  if (command === 'next') setIndex((current) => Math.min(props.jobs.length - 1, current + 1));
  if (command === 'prev') setIndex((current) => Math.max(0, current - 1));
  if (command === 'rubric') setRubricOpen((current) => !current);
  props.onCommand(jobId, command);
}