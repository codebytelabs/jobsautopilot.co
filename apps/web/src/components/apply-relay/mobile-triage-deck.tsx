'use client';

import { useRef, useState, type PointerEvent, type ReactElement } from 'react';

export type RelayTriageJob = {
  id: string;
  title: string;
  company: string;
  countryPack: string;
  applyTier: 0 | 1 | 2 | 3;
  recruiterEmail?: string;
};

const DRAG_COMMIT_PX = 72;

export function MobileTriageDeck(props: {
  jobs: readonly RelayTriageJob[];
  onApprove: (jobId: string) => void;
  onSkip: (jobId: string) => void;
}): ReactElement {
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const dragStartX = useRef(0);
  const job = props.jobs[index];
  if (!job) {
    return (
      <p className="rounded-lg border border-border bg-surface p-4 font-serif text-ink">
        No roles left in this relay batch.
      </p>
    );
  }
  return (
    <section aria-label="Commute triage deck" className="rounded-lg border border-border bg-surface p-4 font-serif text-ink">
      <p className="text-sm text-ink-secondary">{job.company}</p>
      <h2 className="mt-1 text-xl font-medium">{job.title}</h2>
      <article
        className="mt-4 touch-pan-y rounded-md border border-border bg-canvas p-4"
        style={dragX ? { transform: `translateX(${dragX}px)` } : undefined}
        onPointerDown={(e) => beginDrag(e, dragStartX, setDragX)}
        onPointerMove={(e) => moveDrag(e, dragStartX, setDragX)}
        onPointerUp={(e) => endDrag(e, dragX, job.id, props, setIndex, setDragX, props.jobs.length)}
        onPointerCancel={() => setDragX(0)}
      >
        <p className="text-sm text-ink-secondary">Pack {job.countryPack} · tier {job.applyTier}</p>
      </article>
      <TriageButtons jobId={job.id} props={props} setIndex={setIndex} total={props.jobs.length} />
    </section>
  );
}

function TriageButtons(arg: {
  jobId: string;
  props: { onApprove: (id: string) => void; onSkip: (id: string) => void };
  setIndex: (value: number | ((c: number) => number)) => void;
  total: number;
}): ReactElement {
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      <button
        type="button"
        className="min-h-12 rounded-md border border-border-strong bg-canvas px-4 text-sm font-medium text-ink"
        onClick={() => advance(arg.jobId, 'skip', arg.props, arg.setIndex, arg.total)}
      >
        Skip
      </button>
      <button
        type="button"
        className="min-h-12 rounded-md border border-border-strong bg-surface px-4 text-sm font-semibold text-ink"
        onClick={() => advance(arg.jobId, 'approve', arg.props, arg.setIndex, arg.total)}
      >
        Approve
      </button>
    </div>
  );
}

function beginDrag(
  event: PointerEvent,
  dragStartX: { current: number },
  setDragX: (value: number) => void,
): void {
  event.currentTarget.setPointerCapture(event.pointerId);
  dragStartX.current = event.clientX;
  setDragX(0);
}

function moveDrag(
  event: PointerEvent,
  dragStartX: { current: number },
  setDragX: (value: number) => void,
): void {
  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
  setDragX(event.clientX - dragStartX.current);
}

function endDrag(
  event: PointerEvent,
  dragX: number,
  jobId: string,
  props: { onApprove: (id: string) => void; onSkip: (id: string) => void },
  setIndex: (value: number | ((c: number) => number)) => void,
  setDragX: (value: number) => void,
  total: number,
): void {
  event.currentTarget.releasePointerCapture(event.pointerId);
  if (dragX >= DRAG_COMMIT_PX) advance(jobId, 'approve', props, setIndex, total);
  else if (dragX <= -DRAG_COMMIT_PX) advance(jobId, 'skip', props, setIndex, total);
  setDragX(0);
}

function advance(
  jobId: string,
  action: 'approve' | 'skip',
  props: { onApprove: (id: string) => void; onSkip: (id: string) => void },
  setIndex: (value: number | ((c: number) => number)) => void,
  total: number,
): void {
  if (action === 'approve') props.onApprove(jobId);
  else props.onSkip(jobId);
  setIndex((current) => Math.min(total - 1, current + 1));
}