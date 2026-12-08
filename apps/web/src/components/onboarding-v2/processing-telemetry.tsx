'use client';

import { Check, Circle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

const STAGES = [
  'Parsed verified facts from your Base CV',
  'Expanded adjacent role tracks from skills',
  'Built regional CV archetypes for targets',
  'Ranked matched roles across global boards',
] as const;

const STAGE_MS = 300;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function StageRow({ label, status }: { label: string; status: 'pending' | 'active' | 'done' }): ReactElement {
  const icon =
    status === 'done' ? (
      <Check className="size-3.5 text-emerald" aria-hidden="true" />
    ) : status === 'active' ? (
      <Loader2 className="size-3.5 animate-spin text-cobalt" aria-hidden="true" />
    ) : (
      <Circle className="size-3 text-ink-tertiary" aria-hidden="true" />
    );
  return (
    <li className="flex items-start gap-2.5 text-xs text-ink-secondary">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle">{icon}</span>
      <span className={status === 'done' ? 'text-ink' : ''}>{label}</span>
    </li>
  );
}

export interface ProcessingTelemetryProps {
  autostart?: boolean;
}

function stageStatusFor(
  idx: number,
  activeIdx: number,
  isComplete: boolean,
): 'pending' | 'active' | 'done' {
  if (isComplete || idx < activeIdx) return 'done';
  if (idx === activeIdx) return 'active';
  return 'pending';
}

function TelemetryStageList({
  activeIdx,
  isComplete,
}: {
  activeIdx: number;
  isComplete: boolean;
}): ReactElement {
  return (
    <ol className="space-y-2">
      {STAGES.map((label, idx) => (
        <StageRow key={label} label={label} status={stageStatusFor(idx, activeIdx, isComplete)} />
      ))}
    </ol>
  );
}

function TelemetryCompleteActions({ onStudio, onAutopilot }: { onStudio: () => void; onAutopilot: () => void }): ReactElement {
  return (
    <div className="mt-4 flex flex-wrap justify-end gap-2">
      <button
        type="button"
        onClick={onStudio}
        className="rounded-lg border border-cobalt/50 bg-cobalt-tint px-3.5 py-2 text-xs font-semibold text-cobalt hover:bg-cobalt/10"
      >
        Open Studio
      </button>
      <button
        type="button"
        onClick={onAutopilot}
        className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:border-border-strong"
      >
        Go to Autopilot
      </button>
    </div>
  );
}

function clearTelemetryTimer(timerRef: { current: number | null }): void {
  if (timerRef.current !== null && typeof window !== 'undefined') {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

function useProcessingTelemetry(autostart: boolean): {
  activeIdx: number;
  isComplete: boolean;
  finishAll: () => void;
} {
  const [activeIdx, setActiveIdx] = useState(-1);
  const [isComplete, setIsComplete] = useState(false);
  const timerRef = useRef<number | null>(null);

  const finishAll = useCallback((): void => {
    clearTelemetryTimer(timerRef);
    setActiveIdx(STAGES.length);
    setIsComplete(true);
  }, []);

  const runSequence = useCallback((): void => {
    if (prefersReducedMotion()) { finishAll(); return; }
    setActiveIdx(0);
    setIsComplete(false);
    let step = 0;
    const tick = (): void => {
      step += 1;
      if (step >= STAGES.length) { finishAll(); return; }
      setActiveIdx(step);
      timerRef.current = window.setTimeout(tick, STAGE_MS);
    };
    timerRef.current = window.setTimeout(tick, STAGE_MS);
  }, [finishAll]);

  useEffect(() => {
    if (autostart) runSequence();
    return () => clearTelemetryTimer(timerRef);
  }, [autostart, runSequence]);

  return { activeIdx, isComplete, finishAll };
}

function TelemetryPanelHeader({ isComplete, onSkip }: { isComplete: boolean; onSkip: () => void }): ReactElement {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-semibold text-ink">Launch pipeline</span>
      {!isComplete && (
        <button type="button" onClick={onSkip} className="rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-border-strong">
          Skip animation
        </button>
      )}
    </div>
  );
}

export function ProcessingTelemetry({ autostart = true }: ProcessingTelemetryProps): ReactElement {
  const router = useRouter();
  const pipeline = useProcessingTelemetry(autostart);

  return (
    <div className="rounded-xl border border-border bg-surface-subtle p-4" aria-live="polite">
      <TelemetryPanelHeader isComplete={pipeline.isComplete} onSkip={pipeline.finishAll} />
      <TelemetryStageList activeIdx={pipeline.activeIdx} isComplete={pipeline.isComplete} />
      {pipeline.isComplete ? (
        <TelemetryCompleteActions onStudio={() => router.push('/studio')} onAutopilot={() => router.push('/autopilot')} />
      ) : null}
    </div>
  );
}