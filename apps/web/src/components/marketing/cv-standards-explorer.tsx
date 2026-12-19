'use client';

import { CV_ARCHETYPES, type CanonicalArchetypeId, type CvArchetypePolicy } from '@ja/core/country';
import { Check, Download } from 'lucide-react';
import { useState, type ReactElement } from 'react';

const EXPLORER_ORDER: readonly CanonicalArchetypeId[] = [
  'americas_letter',
  'uk_commonwealth_a4',
  'eu_dach_a4',
  'eu_nordic_benelux_a4',
  'mena_gcc_a4',
  'apac_metrics_a4',
  'oceania_a4',
  'global_universal_a4',
];

type TemplateFormat = 'docx' | 'tex' | 'html';

function templateHref(archetype: CanonicalArchetypeId, format: TemplateFormat): string {
  return `/api/public/cv/templates?format=${format}&archetype=${archetype}`;
}

function DownloadButton({ href, label }: { href: string; label: string }): ReactElement {
  return (
    <a
      href={href}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
    >
      <Download className="h-4 w-4 text-ink-tertiary" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

function PolicyDetailList({ archetypeId }: { archetypeId: CanonicalArchetypeId }): ReactElement {
  const policy = CV_ARCHETYPES[archetypeId];
  const rows: readonly string[] = [
    `Paper: ${policy.paperSize === 'letter' ? 'US Letter' : 'A4'} · ${policy.maxPages}–${policy.seniorMaxPages} pages`,
    `Summary: ${policy.showSummary ? policy.summaryHeading : 'Compact header-first layout'}`,
    `Skills block: ${policy.skillsPosition === 'top' ? 'near top' : 'after experience'}`,
    `Photo slot: ${policy.allowPhoto ? 'optional toggle' : 'not used in modern tech hiring'}`,
    `Dates: ${policy.dateFormat} · Spelling: ${policy.spellingLocale}`,
  ];
  return (
    <ul className="space-y-2 text-sm text-ink-secondary">
      {rows.map((row) => (
        <li key={row} className="flex items-start gap-2 text-start">
          <Check className="mt-0.5 size-3.5 shrink-0 text-cobalt" aria-hidden="true" />
          <span>{row}</span>
        </li>
      ))}
      {policy.complianceStripFields.length > 0 ? (
        <li className="flex items-start gap-2 text-start">
          <Check className="mt-0.5 size-3.5 shrink-0 text-cobalt" aria-hidden="true" />
          <span>Compliance strip: {policy.complianceStripFields.join(', ')}</span>
        </li>
      ) : null}
    </ul>
  );
}

function WireframeSkillsBlock(): ReactElement {
  return (
    <div className="flex gap-1">
      <span className="h-1.5 w-6 rounded-[1px] bg-[#1B365D]/30" />
      <span className="h-1.5 w-7 rounded-[1px] bg-[#1B365D]/20" />
      <span className="h-1.5 w-5 rounded-[1px] bg-[#1B365D]/25" />
    </div>
  );
}

function WireframeThumb({ policy }: { policy: CvArchetypePolicy }): ReactElement {
  const aspectClass = policy.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';
  const paperLabel = policy.paperSize === 'letter' ? 'US Letter' : 'A4';
  return (
    <div className="flex w-28 shrink-0 flex-col items-center gap-1.5 sm:w-32" aria-hidden="true">
      <div className={`paper-sheet-shadow flex w-full flex-col gap-1.5 rounded-md border border-border-strong bg-[#FFFFFF] p-2.5 text-[#111827] ${aspectClass}`}>
        <div className="flex items-start justify-between gap-1.5">
          <div className="flex-1 space-y-1">
            <div className="h-2 w-12 rounded-[1px] bg-[#111827]" />
            <div className="h-1 w-16 rounded-[1px] bg-[#404040]/45" />
          </div>
          {policy.allowPhoto ? <div className="h-4 w-4 shrink-0 rounded-[2px] border border-[#1B365D]/40 bg-[#1B365D]/15" /> : null}
        </div>
        {policy.showSummary ? <div className="h-2 w-full rounded-[1px] bg-[#1B365D]/15" /> : null}
        {policy.skillsPosition === 'top' ? <WireframeSkillsBlock /> : null}
        <div className="space-y-1 pt-0.5">
          <div className="h-1 w-8 rounded-[1px] bg-[#1B365D]/60" />
          <div className="h-1 w-full rounded-[1px] bg-[#404040]/25" />
          <div className="h-1 w-11/12 rounded-[1px] bg-[#404040]/20" />
          <div className="h-1 w-4/5 rounded-[1px] bg-[#404040]/20" />
        </div>
        {policy.skillsPosition === 'bottom' ? <div className="mt-auto pt-1"><WireframeSkillsBlock /></div> : null}
      </div>
      <span className="tabular-telemetry text-[11px] font-medium text-ink-tertiary">
        <bdi dir="ltr">{paperLabel}</bdi>
      </span>
    </div>
  );
}

function ArchetypeTab({
  id,
  label,
  isActive,
  onSelect,
}: {
  id: CanonicalArchetypeId;
  label: string;
  isActive: boolean;
  onSelect: (id: CanonicalArchetypeId) => void;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      aria-pressed={isActive}
      className={`min-h-[40px] rounded-lg border px-3 py-2 text-start text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:text-sm ${
        isActive
          ? 'border-cobalt bg-cobalt-tint text-cobalt'
          : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
}

function shortTabLabel(id: CanonicalArchetypeId): string {
  const map: Record<CanonicalArchetypeId, string> = {
    americas_letter: 'Americas Letter',
    uk_commonwealth_a4: 'UK 2-Page',
    eu_dach_a4: 'Europe / DACH',
    eu_nordic_benelux_a4: 'Nordics / NL',
    mena_gcc_a4: 'Middle East / GCC',
    apac_metrics_a4: 'India & APAC',
    oceania_a4: 'AU / NZ',
    global_universal_a4: 'Worldwide',
  };
  return map[id];
}

function CvStandardsIntro(): ReactElement {
  return (
    <div className="max-w-2xl text-start">
      <h2 id="cv-standards-heading" className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Global CV standards &amp; free starter templates
      </h2>
      <p className="mt-3 text-base text-ink-secondary">
        Inspect hiring-manager consensus for each region, then download blank ATS-safe starters in Word, LaTeX, or
        downloadable HTML.
      </p>
    </div>
  );
}

function ExplorerDetailPanel({ activeId }: { activeId: CanonicalArchetypeId }): ReactElement {
  const policy = CV_ARCHETYPES[activeId];
  return (
    <article className="rounded-xl border border-border bg-surface p-6 text-start">
      <h3 className="font-sans text-lg font-semibold tracking-tight text-ink">{policy.label}</h3>
      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <PolicyDetailList archetypeId={activeId} />
        <WireframeThumb policy={policy} />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <DownloadButton href={templateHref(activeId, 'docx')} label="Download .docx template" />
        <DownloadButton href={templateHref(activeId, 'tex')} label="Download LaTeX (.tex)" />
        <DownloadButton href={templateHref(activeId, 'html')} label="Download HTML (.html)" />
      </div>
    </article>
  );
}

export function CvStandardsExplorer(): ReactElement {
  const [activeId, setActiveId] = useState<CanonicalArchetypeId>('americas_letter');

  return (
    <section
      id="cv-standards"
      aria-labelledby="cv-standards-heading"
      className="border-b border-border bg-surface-subtle/50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <CvStandardsIntro />
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2" role="group" aria-label="CV archetype regions">
            {EXPLORER_ORDER.map((id) => (
              <ArchetypeTab
                key={id}
                id={id}
                label={shortTabLabel(id)}
                isActive={id === activeId}
                onSelect={setActiveId}
              />
            ))}
          </div>
          <ExplorerDetailPanel activeId={activeId} />
        </div>
      </div>
    </section>
  );
}