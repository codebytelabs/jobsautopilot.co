import type { MatchGrade } from '@ja/core/types';
import type { ReactElement } from 'react';
import { BdiRun } from '../primitives/bdi-run';
import { cn } from '../utils/cn';

export interface GradePillProps {
  grade: MatchGrade;
  score?: number | undefined;
  showLabel?: boolean | undefined;
  className?: string | undefined;
}

interface GradeVisualMeta {
  marker: string;
  label: string;
  classes: string;
}

const GRADE_META: Record<MatchGrade, GradeVisualMeta> = {
  A: {
    marker: '●',
    label: 'Strong match',
    classes:
      'bg-[var(--signal-emerald-tint)] text-[var(--signal-emerald)] border-[var(--signal-emerald-border)]',
  },
  B: {
    marker: '◐',
    label: 'Good match',
    classes:
      'bg-[var(--signal-cobalt-tint)] text-[var(--signal-cobalt)] border-[var(--signal-cobalt-border)]',
  },
  C: {
    marker: '○',
    label: 'Stretch match',
    classes:
      'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-strong)]',
  },
  D: {
    marker: '△',
    label: 'Weak fit',
    classes:
      'bg-[var(--signal-amber-tint)] text-[var(--signal-amber)] border-[var(--signal-amber-border)]',
  },
  F: {
    marker: '⊘',
    label: 'Filtered out',
    classes:
      'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border-[var(--signal-crimson-border)]',
  },
};

export function GradePill({
  grade,
  score,
  showLabel = false,
  className,
}: GradePillProps): ReactElement {
  const meta = GRADE_META[grade];
  const roundedScore = score !== undefined ? Math.round(score) : undefined;
  const ariaLabel =
    roundedScore !== undefined
      ? `Fit grade ${grade}, ${roundedScore} out of 100, ${meta.label}`
      : `Fit grade ${grade}, ${meta.label}`;

  return (
    <span
      aria-label={ariaLabel}
      className={cn(
        'inline-flex min-h-[24px] items-center gap-1.5 rounded-[var(--radius-xs)] border ps-2 pe-2 py-0.5 text-start text-xs font-semibold leading-none',
        meta.classes,
        className,
      )}
    >
      <span aria-hidden="true" className="text-[11px] leading-none">
        {meta.marker}
      </span>
      <BdiRun className="text-xs font-semibold">
        {roundedScore !== undefined ? `${grade} · ${roundedScore}` : grade}
      </BdiRun>
      {showLabel ? <span className="font-sans font-medium">{meta.label}</span> : null}
    </span>
  );
}
