import type { GhostRiskLevel } from '@ja/core/types';
import { AlertTriangle, CheckCircle2, OctagonAlert } from 'lucide-react';
import type { ReactElement } from 'react';
import { BdiRun } from '../primitives/bdi-run';
import { cn } from '../utils/cn';

export interface GhostRiskMeterProps {
  level: GhostRiskLevel;
  score?: number | undefined;
  className?: string | undefined;
}

interface GhostRiskMeta {
  label: string;
  activeBars: 1 | 2 | 3;
  classes: string;
  barActiveClass: string;
}

const GHOST_RISK_META: Record<GhostRiskLevel, GhostRiskMeta> = {
  low: {
    label: 'Low Ghost Risk',
    activeBars: 1,
    classes:
      'bg-[var(--signal-emerald-tint)] text-[var(--signal-emerald)] border-[var(--signal-emerald-border)]',
    barActiveClass: 'bg-[var(--signal-emerald)]',
  },
  medium: {
    label: 'Medium Ghost Risk',
    activeBars: 2,
    classes:
      'bg-[var(--signal-amber-tint)] text-[var(--signal-amber)] border-[var(--signal-amber-border)]',
    barActiveClass: 'bg-[var(--signal-amber)]',
  },
  high: {
    label: 'High Ghost Risk',
    activeBars: 3,
    classes:
      'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border-[var(--signal-crimson-border)]',
    barActiveClass: 'bg-[var(--signal-crimson)]',
  },
};

function GhostRiskIcon({ level }: { level: GhostRiskLevel }): ReactElement {
  const iconClass = 'h-3.5 w-3.5 shrink-0';
  if (level === 'low') {
    return <CheckCircle2 className={iconClass} aria-hidden="true" />;
  }
  if (level === 'medium') {
    return <AlertTriangle className={iconClass} aria-hidden="true" />;
  }
  return <OctagonAlert className={iconClass} aria-hidden="true" />;
}

export function GhostRiskMeter({
  level,
  score,
  className,
}: GhostRiskMeterProps): ReactElement {
  const meta = GHOST_RISK_META[level];
  const ariaLabel =
    score !== undefined
      ? `${meta.label} (${Math.round(score)}%), private likelihood signal`
      : `${meta.label}, private likelihood signal`;

  return (
    <span
      aria-label={ariaLabel}
      className={cn(
        'inline-flex min-h-[24px] items-center gap-1.5 rounded-[var(--radius-xs)] border ps-2 pe-2 py-0.5 text-start text-xs font-medium leading-tight',
        meta.classes,
        className,
      )}
    >
      <GhostRiskIcon level={level} />
      <span>{meta.label}</span>
      <span aria-hidden="true" className="inline-flex items-end gap-0.5">
        {([1, 2, 3] as const).map((step) => (
          <span
            key={step}
            className={cn(
              'inline-block w-1 rounded-[1px]',
              step === 1 ? 'h-1.5' : step === 2 ? 'h-2' : 'h-2.5',
              step <= meta.activeBars ? meta.barActiveClass : 'bg-current opacity-25',
            )}
          />
        ))}
      </span>
      {score !== undefined ? (
        <BdiRun className="text-[11px] opacity-85">{Math.round(score)}%</BdiRun>
      ) : null}
    </span>
  );
}
