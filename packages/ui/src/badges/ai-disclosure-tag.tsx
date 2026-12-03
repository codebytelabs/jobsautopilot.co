import { Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { BdiRun } from '../primitives/bdi-run';
import { cn } from '../utils/cn';

export type AiDisclosureStatus = 'grounded' | 'review_required';

export interface AiDisclosureTagProps {
  label?: string | undefined;
  status?: AiDisclosureStatus | undefined;
  factIds?: readonly string[] | undefined;
  onExplain?: (() => void) | undefined;
  explainLabel?: string | undefined;
  className?: string | undefined;
}

const AI_TAG_CLASSES: Record<AiDisclosureStatus, string> = {
  grounded:
    'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-strong)]',
  review_required:
    'bg-[var(--signal-amber-tint)] text-[var(--signal-amber)] border-[var(--signal-amber-border)]',
};

function FactIdChipList({ factIds }: { factIds: readonly string[] }): ReactElement {
  return (
    <span className="inline-flex items-center gap-1">
      {factIds.map((factId) => (
        <BdiRun
          key={factId}
          className="rounded-[var(--radius-2xs)] border border-[var(--border-default)] bg-[var(--bg-surface)] ps-1 pe-1 text-[11px] text-[var(--ink-primary)]"
        >
          {factId}
        </BdiRun>
      ))}
    </span>
  );
}

export function AiDisclosureTag({
  label = 'AI-assisted draft · Grounded in your verified facts',
  status = 'grounded',
  factIds,
  onExplain,
  explainLabel = 'Why?',
  className,
}: AiDisclosureTagProps): ReactElement {
  return (
    <span
      role="note"
      aria-label={`EU AI Act Article 50 disclosure: ${label}`}
      className={cn(
        'inline-flex min-h-[24px] flex-wrap items-center gap-1.5 rounded-[var(--radius-xs)] border ps-2 pe-2 py-0.5 text-start text-xs font-medium leading-tight',
        AI_TAG_CLASSES[status],
        className,
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      {factIds && factIds.length > 0 ? <FactIdChipList factIds={factIds} /> : null}
      {onExplain ? (
        <button
          type="button"
          onClick={onExplain}
          aria-label={`Explain AI provenance (${explainLabel})`}
          className="ms-0.5 underline underline-offset-2 hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          {explainLabel}
        </button>
      ) : null}
    </span>
  );
}
