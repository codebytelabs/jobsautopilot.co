'use client';

import type { AutopilotActivityEvent } from '@ja/core/types';
import { Activity } from 'lucide-react';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

const EVENT_STYLE_MAP: Record<AutopilotActivityEvent['actionType'], { label: string; pillClass: string }> = {
  auto_applied: { label: 'Confirmed Send', pillClass: 'bg-emerald-tint text-emerald' },
  held_dream_role: { label: 'Dream Hold', pillClass: 'bg-amber-tint text-amber' },
  paused_captcha: { label: 'Portal Pause', pillClass: 'bg-amber-tint text-amber' },
  reply_received: { label: 'Reply Received', pillClass: 'bg-cobalt-tint text-cobalt' },
  restitched: { label: 'CV Re-Stitched', pillClass: 'bg-cobalt-tint text-cobalt' },
  discovered: { label: 'Matched', pillClass: 'bg-surface-subtle text-ink-secondary' },
};

function humanizeSummary(summary: string): string {
  return summary
    .replaceAll('Paused (portal 1click)', 'Ready for 1-click fill')
    .replaceAll('Paused (captcha or login)', 'Awaiting login or check');
}

function ActivityEventRow({ event }: { event: AutopilotActivityEvent }): ReactElement {
  const badge = EVENT_STYLE_MAP[event.actionType];

  return (
    <li className="relative flex gap-3 border-s border-border ps-4 pb-4 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute -start-[3px] top-1.5 h-2.5 w-1 rounded-xs bg-cobalt"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.pillClass}`}>
            {badge.label}
          </span>
          <span className="tabular-telemetry text-[11px] text-ink-tertiary">
            <bdi dir="ltr">{event.timestampLabel}</bdi>
          </span>
        </div>
        <p className="text-xs font-semibold text-ink">
          {event.company} · <span className="font-medium text-ink-secondary">{event.roleTitle}</span>
        </p>
        <p className="text-xs leading-relaxed text-ink-secondary">{humanizeSummary(event.summary)}</p>
        <p className="text-[11px] text-ink-tertiary">{event.loopName}</p>
      </div>
    </li>
  );
}

export function LiveActivityStream(): ReactElement {
  const { state } = useAutopilot();
  const events = state.activityFeed.slice(0, 10);

  return (
    <section
      aria-label="Live autopilot activity stream"
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4"
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-cobalt" aria-hidden="true" />
          <h2 className="font-sans text-base font-semibold tracking-tight text-ink">
            Live Autopilot Stream
          </h2>
        </div>
        <span className="tabular-telemetry text-xs text-ink-tertiary">
          Last run: <bdi dir="ltr">{state.settings.lastCycleAtLabel}</bdi>
        </span>
      </header>

      <ol className="ms-1.5 space-y-1 pt-1">
        {events.map((event) => (
          <ActivityEventRow key={event.id} event={event} />
        ))}
      </ol>
    </section>
  );
}
