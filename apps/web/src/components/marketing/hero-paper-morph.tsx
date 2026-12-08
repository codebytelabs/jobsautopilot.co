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

function ExperienceShowcase(): ReactElement {
  return (
    <section className="mt-2">
      <p className="border-b border-[#E5E7EB] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#374151]">Experience</p>
      <div className="mt-1">
        <div className="flex items-baseline justify-between gap-2 font-semibold text-[#111827]">
          <span>Staff Infrastructure Engineer · PayFlow</span>
          <span className="text-[8.5px] font-normal text-[#4B5563]">2023 – Present</span>
        </div>
        <ul className="mt-0.5 list-disc space-y-0.5 ps-3.5 text-[#374151]">
          <li>Architected Kafka payment pipelines in Go processing 42,000 events/sec at 18ms p99 latency across 3 AWS regions.</li>
          <li>Scaled Terraform multi-cluster failover for PostgreSQL and Redis, reducing checkout tail latency by 38%.</li>
        </ul>
      </div>
      <div className="mt-1.5">
        <div className="flex items-baseline justify-between gap-2 font-semibold text-[#111827]">
          <span>Senior AI Platform Engineer · Verve AI</span>
          <span className="text-[8.5px] font-normal text-[#4B5563]">2021 – 2023</span>
        </div>
        <ul className="mt-0.5 list-disc space-y-0.5 ps-3.5 text-[#374151]">
          <li>
            Built production Python + pgvector RAG orchestration over <bdi dir="ltr">14M</bdi> records achieving{' '}
            <bdi dir="ltr">94%</bdi> precision.
          </li>
          <li className="list-none pt-0.5 text-[8.5px] font-medium text-[#065F46]">Every claim 100% grounded in candidate career history</li>
        </ul>
      </div>
    </section>
  );
}

function PaperBody({ archetypeId, theme }: { archetypeId: CanonicalArchetypeId; theme: CvVisualTheme }): ReactElement {
  const policy = CV_ARCHETYPES[archetypeId];
  const bodyClass = theme === 'classic_engineering' ? 'font-serif text-[10px] leading-snug' : 'font-sans text-[10px] leading-snug';
  return (
    <div className={`${bodyClass} text-[#111827]`}>
      <MetricsStrip theme={theme} />
      {policy.showSummary ? (
        <section className="mt-2">
          <p className="border-b border-[#E5E7EB] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#374151]">{policy.summaryHeading}</p>
          <p className="mt-1 text-[#374151]">
            Principal engineer with 7+ years scaling distributed Go payment systems, production RAG pipelines, and multi-region Kubernetes platforms across {policy.paperSize} markets.
          </p>
        </section>
      ) : null}
      {policy.skillsPosition === 'top' ? <SkillsBlock /> : null}
      <ExperienceShowcase />
      {policy.skillsPosition === 'bottom' ? <SkillsBlock /> : null}
      <section className="mt-2">
        <p className="border-b border-[#E5E7EB] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#374151]">Education</p>
        <p className="mt-0.5 text-[#374151]">B.S. Computer Science · UC Berkeley</p>
      </section>
      {policy.showReferees ? <p className="mt-1.5 text-[8.5px] text-[#4B5563]">Referees: Available upon request</p> : null}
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
      <p className="border-b border-[#E5E7EB] pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#374151]">Technical Skills</p>
      <p className="mt-0.5 text-[#374151]">Go, TypeScript, Python, Kafka, Kubernetes, Terraform, PostgreSQL, pgvector, Redis</p>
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

  return (
    <div className="flex flex-col gap-2.5">
      <ArchetypePillRow activeId={archetypeId} onSelect={onArchetypeChange} />
      <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
      <div className="w-full max-w-lg rounded-2xl border border-border-strong bg-surface-sunken p-3">
        <div
          className="w-full overflow-hidden rounded-sm border border-[#E5E7EB] bg-[#FFFFFF] p-4 paper-sheet-shadow sm:p-5"
          aria-label={`CV paper preview — ${policy.label}`}
        >
          <PaperBody archetypeId={archetypeId} theme={theme} />
        </div>
      </div>
      <p className="text-xs text-ink-tertiary">
        Sample preview · <bdi dir="ltr">{policy.paperSize === 'letter' ? 'US Letter' : 'A4'}</bdi> · {policy.maxPages === policy.seniorMaxPages ? `${policy.maxPages}` : `${policy.maxPages}–${policy.seniorMaxPages}`} page target · {policy.spellingLocale}
      </p>
    </div>
  );
}