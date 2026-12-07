'use client';

import type { ApplicationStatus } from '@ja/core/types';
import Link from 'next/link';
import type { KeyboardEvent, ReactElement } from 'react';

export type TrackerApplication = {
  id: string;
  title: string;
  company: string;
  status: ApplicationStatus;
  adapter_id: string | null;
};

export function ApplicationCard(props: {
  app: TrackerApplication;
  onMove: (appId: string, direction: -1 | 1) => void;
}): ReactElement {
  return (
    <article
      tabIndex={0}
      className="rounded-md border border-border bg-surface p-3 shadow-sm focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-cobalt"
      onKeyDown={(event) => onCardKey(event, props.app.id, props.onMove)}
    >
      <p className="text-xs text-ink-tertiary">{props.app.company}</p>
      <h3 className="font-medium text-ink">{props.app.title}</h3>
      {props.app.adapter_id ? (
        <p className="mt-1 text-xs text-ink-secondary">ATS: {props.app.adapter_id}</p>
      ) : null}
      <CardActions app={props.app} onMove={props.onMove} />
    </article>
  );
}

function CardActions(props: {
  app: TrackerApplication;
  onMove: (appId: string, direction: -1 | 1) => void;
}): ReactElement {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        aria-label={`Move ${props.app.title} to previous stage`}
        className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md border border-border px-3 text-sm text-ink-secondary hover:bg-surface-subtle"
        onClick={() => props.onMove(props.app.id, -1)}
      >
        Prev
      </button>
      <button
        type="button"
        aria-label={`Move ${props.app.title} to next stage`}
        className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md border border-border px-3 text-sm text-ink-secondary hover:bg-surface-subtle"
        onClick={() => props.onMove(props.app.id, 1)}
      >
        Next
      </button>
      <Link
        href={`/tracker/${props.app.id}/prep`}
        className="inline-flex min-h-12 items-center justify-center rounded-md bg-cobalt-btn px-3 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        Open dossier
      </Link>
    </div>
  );
}

function onCardKey(
  event: KeyboardEvent<HTMLElement>,
  appId: string,
  onMove: (appId: string, direction: -1 | 1) => void,
): void {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    onMove(appId, -1);
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    onMove(appId, 1);
  }
}