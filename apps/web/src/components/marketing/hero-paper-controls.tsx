'use client';

import type { CanonicalArchetypeId, CvArchetypePolicy } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { FileText } from 'lucide-react';
import type { ChangeEvent, ReactElement } from 'react';
import {
  HERO_ARCHETYPES,
  HERO_CV_SAMPLE,
  THEME_OPTIONS,
  type HeroCvViewMode,
} from './hero-paper-samples';

const VIEW_BTN_BASE =
  'min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[34px] sm:py-1';

export function ThemeSelectorBar({
  theme,
  onThemeChange,
}: {
  theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="CV visual theme">
      {THEME_OPTIONS.map((opt) => {
        const active = theme === opt.id;
        const tone = active
          ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover'
          : 'border border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink';
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onThemeChange(opt.id)}
            className={`min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[36px] sm:py-1.5 ${tone}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function ViewModeToggle({
  viewMode,
  onViewModeChange,
}: {
  viewMode: HeroCvViewMode;
  onViewModeChange: (mode: HeroCvViewMode) => void;
}): ReactElement {
  const options: readonly { readonly id: HeroCvViewMode; readonly label: string }[] = [
    { id: 'original', label: 'Original CV' },
    { id: 'tailored', label: 'Fact-Locked Tailored' },
  ];
  return (
    <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="CV tailoring view">
      {options.map((opt) => {
        const active = viewMode === opt.id;
        const tone = active ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink';
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onViewModeChange(opt.id)}
            className={`${VIEW_BTN_BASE} ${tone}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function FormatAndViewBar({
  archetypeId,
  viewMode,
  onArchetypeChange,
  onViewModeChange,
}: {
  archetypeId: CanonicalArchetypeId;
  viewMode: HeroCvViewMode;
  onArchetypeChange: (id: CanonicalArchetypeId) => void;
  onViewModeChange: (mode: HeroCvViewMode) => void;
}): ReactElement {
  const onSelect = (event: ChangeEvent<HTMLSelectElement>): void => {
    onArchetypeChange(event.target.value as CanonicalArchetypeId);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <select
        aria-label="Regional CV format"
        value={archetypeId}
        onChange={onSelect}
        className="min-h-[40px] rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:min-h-[36px] sm:py-1.5"
      >
        {HERO_ARCHETYPES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <ViewModeToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
    </div>
  );
}

export function DeskHeaderStrip({ policy }: { policy: CvArchetypePolicy }): ReactElement {
  const paperLabel = policy.paperSize === 'letter' ? 'US Letter' : 'A4';
  const pageTarget =
    policy.maxPages === policy.seniorMaxPages ? `${policy.maxPages}` : `${policy.maxPages}–${policy.seniorMaxPages}`;
  return (
    <div className="mb-2.5 flex items-center justify-between px-1 text-[11px] font-medium text-ink-secondary">
      <span className="inline-flex items-center gap-1.5">
        <FileText className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>{HERO_CV_SAMPLE.fileName}</span>
      </span>
      <span className="tabular-telemetry">
        <bdi dir="ltr">{paperLabel} · {pageTarget} pg</bdi>
      </span>
    </div>
  );
}
