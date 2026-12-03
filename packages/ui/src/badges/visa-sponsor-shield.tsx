import type { SponsorConfidence } from '@ja/core/types';
import {
  FileCheck2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ShieldQuestion,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { BdiRun } from '../primitives/bdi-run';
import { cn } from '../utils/cn';

export interface VisaSponsorShieldProps {
  status: SponsorConfidence;
  filingCount?: number | undefined;
  onInspect?: (() => void) | undefined;
  expanded?: boolean | undefined;
  className?: string | undefined;
}

interface SponsorMeta {
  label: string;
  classes: string;
}

const SPONSOR_META: Record<SponsorConfidence, SponsorMeta> = {
  verified_sponsor: {
    label: 'Verified Sponsor',
    classes:
      'bg-[var(--signal-emerald-tint)] text-[var(--signal-emerald)] border-[var(--signal-emerald-border)]',
  },
  historical_sponsor: {
    label: 'Past Sponsor',
    classes:
      'bg-[var(--signal-cobalt-tint)] text-[var(--signal-cobalt)] border-[var(--signal-cobalt-border)]',
  },
  jd_mentioned: {
    label: 'Sponsor Mentioned',
    classes:
      'bg-[var(--signal-cobalt-tint)] text-[var(--signal-cobalt)] border-[var(--signal-cobalt-border)]',
  },
  explicitly_excluded: {
    label: 'No Sponsorship',
    classes:
      'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border-[var(--signal-crimson-border)]',
  },
  sanctioned_employer: {
    label: 'Sanctioned Employer',
    classes:
      'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border-[var(--signal-crimson-border)]',
  },
  unverified: {
    label: 'Sponsor Unverified',
    classes:
      'bg-[var(--signal-amber-tint)] text-[var(--signal-amber)] border-[var(--signal-amber-border)]',
  },
};

function SponsorIcon({ status }: { status: SponsorConfidence }): ReactElement {
  const iconClass = 'h-3.5 w-3.5 shrink-0';
  switch (status) {
    case 'verified_sponsor':
      return <ShieldCheck className={iconClass} aria-hidden="true" />;
    case 'historical_sponsor':
      return <Shield className={iconClass} aria-hidden="true" />;
    case 'jd_mentioned':
      return <FileCheck2 className={iconClass} aria-hidden="true" />;
    case 'explicitly_excluded':
      return <ShieldOff className={iconClass} aria-hidden="true" />;
    case 'sanctioned_employer':
      return <ShieldAlert className={iconClass} aria-hidden="true" />;
    case 'unverified':
      return <ShieldQuestion className={iconClass} aria-hidden="true" />;
  }
}

export function VisaSponsorShield({
  status,
  filingCount,
  onInspect,
  expanded,
  className,
}: VisaSponsorShieldProps): ReactElement {
  const meta = SPONSOR_META[status];
  const baseClasses = cn(
    'inline-flex min-h-[24px] items-center gap-1.5 rounded-[var(--radius-xs)] border ps-2 pe-2 py-0.5 text-start text-xs font-medium leading-tight',
    meta.classes,
    onInspect &&
      'cursor-pointer hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
    className,
  );
  const content = (
    <>
      <SponsorIcon status={status} />
      <span>{meta.label}</span>
      {filingCount !== undefined ? (
        <BdiRun className="text-[11px] opacity-85">({filingCount})</BdiRun>
      ) : null}
    </>
  );

  if (onInspect) {
    return (
      <button
        type="button"
        onClick={onInspect}
        aria-expanded={expanded}
        className={baseClasses}
      >
        {content}
      </button>
    );
  }

  return <span className={baseClasses}>{content}</span>;
}
