'use client';

import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import type { ReactElement } from 'react';

const HERO_ARCHETYPES: readonly { id: CanonicalArchetypeId; label: string }[] = [
  { id: 'americas_letter', label: 'Americas Letter' },
  { id: 'uk_commonwealth_a4', label: 'UK A4' },
  { id: 'eu_dach_a4', label: 'Europe A4' },
  { id: 'mena_gcc_a4', label: 'GCC A4' },
  { id: 'apac_metrics_a4', label: 'APAC A4' },
  { id: 'oceania_a4', label: 'AU/NZ A4' },
];

export interface HeroPaperMorphProps {
  archetypeId: CanonicalArchetypeId;
  theme: CvVisualTheme;
  onArchetypeChange: (id: CanonicalArchetypeId) => void;
  onThemeChange: (theme: CvVisualTheme) => void;
}

function ArchetypePillRow({
  activeId,
  onSelect,
}: {
  activeId: CanonicalArchetypeId;
  onSelect: (id: CanonicalArchetypeId) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Regional CV format preview">
      {HERO_ARCHETYPES.map((item) => {
        const pressed = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(item.id)}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              pressed
                ? 'border-cobalt bg-cobalt-tint text-cobalt'
                : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

const THEME_OPTIONS: readonly { id: CvVisualTheme; label: string }[] = [
  { id: 'classic_engineering', label: 'Classic' },
  { id: 'modern_minimal', label: 'Modern Minimal' },
];

function ThemeToggle({
  theme,
  onThemeChange,
}: {
  theme: CvVisualTheme;
  onThemeChange: (next: CvVisualTheme) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
      <span>Theme:</span>
      <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="CV visual theme">
        {THEME_OPTIONS.map((opt) => {
          const active = theme === opt.id;
          const tone = active ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover' : 'text-ink-secondary hover:text-ink';
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onThemeChange(opt.id)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${tone}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PaperBody({ archetypeId, theme }: { archetypeId: CanonicalArchetypeId; theme: CvVisualTheme }): ReactElement {
  const policy = CV_ARCHETYPES[archetypeId];
  const isClassic = theme === 'classic_engineering';
  const bodyClass = isClassic ? 'font-serif text-[10px] leading-snug' : 'font-sans text-[10px] leading-snug';

  return (
    <div className={`${bodyClass} text-[#111827]`}>
      <MetricsStrip theme={theme} />
      {policy.showSummary ? (
        <section className="mt-2">
          <p className="text-[9px] font-bold uppercase tracking-wide text-[#4B5563]">{policy.summaryHeading}</p>
          <p className="mt-0.5 text-[#4B5563]">
            Principal engineer shipping grounded CV retailoring across {policy.paperSize} markets.
          </p>
        </section>
      ) : null}
      {policy.skillsPosition === 'top' ? <SkillsBlock /> : null}
      <section className="mt-2">
        <p className="text-[9px] font-bold uppercase tracking-wide text-[#4B5563]">Experience</p>
        <ul className="mt-1 list-none space-y-1 ps-0">
          <li>
            Built production Python + pgvector RAG orchestration over <bdi dir="ltr">14M</bdi> records achieving{' '}
            <bdi dir="ltr">94%</bdi> precision.
          </li>
          <li className="text-[9px] font-medium text-[#065F46]">Verified metrics — zero invented claims</li>
        </ul>
      </section>
      {policy.skillsPosition === 'bottom' ? <SkillsBlock /> : null}
      {policy.showReferees ? (
        <p className="mt-2 text-[9px] text-[#4B5563]">Referees: Available upon request</p>
      ) : null}
    </div>
  );
}

function MetricsStrip({ theme }: { theme: CvVisualTheme }): ReactElement {
  const nameClass =
    theme === 'classic_engineering'
      ? 'font-serif text-[15px] font-semibold tracking-tight text-[#111827]'
      : 'font-sans text-[15px] font-semibold tracking-tight text-[#111827]';
  return (
    <header className="border-b border-[#E5E7EB] pb-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={nameClass}>Alex Rivera</p>
          <p className="text-[10px] text-[#4B5563]">Principal AI &amp; Backend Engineer</p>
          <p className="text-[9px] text-[#4B5563]">Berlin / Remote · EU work authorization noted</p>
        </div>
        <span className="tabular-telemetry shrink-0 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-medium text-[#065F46]">
          <bdi dir="ltr">ATS 99/100</bdi>
        </span>
      </div>
    </header>
  );
}

function SkillsBlock(): ReactElement {
  return (
    <section className="mt-2">
      <p className="text-[9px] font-bold uppercase tracking-wide text-[#4B5563]">Technical Skills</p>
      <p className="mt-0.5 text-[#4B5563]">Python · Go · Kafka · Kubernetes · PostgreSQL</p>
    </section>
  );
}

export function HeroPaperMorph({
  archetypeId,
  theme,
  onArchetypeChange,
  onThemeChange,
}: HeroPaperMorphProps): ReactElement {
  const policy = CV_ARCHETYPES[archetypeId];
  const ratioClass = policy.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';

  return (
    <div className="flex flex-col gap-3">
      <ArchetypePillRow activeId={archetypeId} onSelect={onArchetypeChange} />
      <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
      <div className="w-full max-w-md rounded-2xl border border-border-strong bg-surface-sunken p-4">
        <div
          className={`${ratioClass} w-full overflow-hidden rounded-sm border border-[#E5E7EB] bg-[#FFFFFF] p-4 paper-sheet-shadow sm:p-5`}
          aria-label={`CV paper preview — ${policy.label}`}
        >
          <PaperBody archetypeId={archetypeId} theme={theme} />
        </div>
      </div>
      <p className="text-xs text-ink-tertiary">
        <bdi dir="ltr">{policy.paperSize === 'letter' ? 'US Letter' : 'A4'}</bdi>
        {' · '}
        {policy.maxPages}–{policy.seniorMaxPages} page target · {policy.spellingLocale}
      </p>
    </div>
  );
}