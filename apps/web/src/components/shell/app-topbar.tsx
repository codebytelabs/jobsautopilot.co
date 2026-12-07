'use client';

import Link from 'next/link';
import { LayoutTemplate, Zap, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { NewLoopModal } from './new-loop-modal';
import { ThemeToggle } from './theme-toggle';

function MasterAutopilotButton(props: {
  enabled: boolean;
  activeLoopsCount: number;
  dailyCap: number;
  onToggle: () => void;
}): ReactElement {
  const pillStyle = props.enabled
    ? 'border-emerald/30 bg-emerald-tint text-emerald'
    : 'border-border bg-surface-subtle text-ink-secondary hover:text-ink';
  const dotStyle = props.enabled ? 'bg-emerald animate-pulse' : 'bg-ink-tertiary';

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={props.onToggle}
        aria-pressed={props.enabled}
        className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors ${pillStyle}`}
      >
        <span className={`size-2 rounded-full ${dotStyle}`} aria-hidden="true" />
        <span>{props.enabled ? 'Autopilot ON' : 'Autopilot Paused'}</span>
      </button>
      <span className="hidden text-xs text-ink-secondary sm:inline">
        <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">
          {props.activeLoopsCount}
        </bdi>{' '}
        Active Loops · Daily cap{' '}
        <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">
          {props.dailyCap}
        </bdi>
      </span>
    </div>
  );
}

function TopbarActions(props: {
  onRunCycle: () => void;
  onOpenNewLoop: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href="/studio"
        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-cobalt/35 bg-cobalt-tint px-3 text-xs font-semibold text-cobalt transition-colors hover:border-cobalt"
      >
        <LayoutTemplate className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Open 3-Pane Studio</span>
      </Link>
      <button
        type="button"
        onClick={props.onRunCycle}
        className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cobalt px-3 text-xs font-semibold text-surface transition-opacity hover:opacity-90"
      >
        <Zap className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Run Autopilot Cycle</span>
      </button>
      <button
        type="button"
        onClick={props.onOpenNewLoop}
        className="inline-flex h-9 items-center gap-1 rounded-md border border-border bg-surface-subtle px-3 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-canvas"
      >
        <span>+ New Loop</span>
      </button>
      <ThemeToggle />
    </div>
  );
}

function CycleFeedbackBanner(props: {
  message: string;
  onDismiss: () => void;
}): ReactElement {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 border-t border-border bg-emerald-tint px-4 py-2 text-xs font-medium text-emerald md:px-6"
    >
      <span className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-emerald" aria-hidden="true" />
        <span>{props.message}</span>
      </span>
      <button
        type="button"
        onClick={props.onDismiss}
        aria-label="Dismiss cycle status banner"
        className="rounded p-1 text-emerald transition-opacity hover:opacity-75"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function AppTopbar(): ReactElement {
  const { state, cycleBannerMessage, clearCycleBanner, toggleMasterAutopilot, runAutopilotCycle } =
    useAutopilot();
  const [isLoopModalOpen, setIsLoopModalOpen] = useState(false);
  const activeLoopsCount = state.loops.filter((loop) => loop.isActive).length;

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-6">
        <MasterAutopilotButton
          enabled={state.settings.masterAutopilotEnabled}
          activeLoopsCount={activeLoopsCount}
          dailyCap={state.settings.dailyApplicationCap}
          onToggle={toggleMasterAutopilot}
        />
        <TopbarActions
          onRunCycle={() => runAutopilotCycle()}
          onOpenNewLoop={() => setIsLoopModalOpen(true)}
        />
      </div>
      {cycleBannerMessage ? (
        <CycleFeedbackBanner message={cycleBannerMessage} onDismiss={clearCycleBanner} />
      ) : null}
      <NewLoopModal open={isLoopModalOpen} onClose={() => setIsLoopModalOpen(false)} />
    </header>
  );
}
