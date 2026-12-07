'use client';

import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import { Download } from 'lucide-react';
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
      className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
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
    <ul className="mt-4 space-y-2 text-sm text-ink-secondary">
      {rows.map((row) => (
        <li key={row} className="flex gap-2 text-start">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cobalt" aria-hidden="true" />
          <span>{row}</span>
        </li>
      ))}
      {policy.complianceStripFields.length > 0 ? (
        <li className="flex gap-2 text-start">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cobalt" aria-hidden="true" />
          <span>Compliance strip: {policy.complianceStripFields.join(', ')}</span>
        </li>
      ) : null}
    </ul>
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
      className={`rounded-lg border px-3 py-2 text-start text-xs font-medium transition-colors sm:text-sm ${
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
      <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">Regional standards</p>
      <h2 id="cv-standards-heading" className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Global CV standards &amp; free starter templates
      </h2>
      <p className="mt-3 text-base text-ink-secondary">
        Inspect hiring-manager consensus for each region, then download blank ATS-safe starters in Word, LaTeX, or
        print-ready HTML.
      </p>
    </div>
  );
}

function ExplorerDetailPanel({ activeId }: { activeId: CanonicalArchetypeId }): ReactElement {
  const policy = CV_ARCHETYPES[activeId];
  return (
    <article className="rounded-xl border border-border bg-surface p-6">
      <h3 className="font-sans text-lg font-semibold tracking-tight text-ink">{policy.label}</h3>
      <PolicyDetailList archetypeId={activeId} />
      <div className="mt-6 flex flex-wrap gap-2">
        <DownloadButton href={templateHref(activeId, 'docx')} label="Download .docx template" />
        <DownloadButton href={templateHref(activeId, 'tex')} label="Download LaTeX (.tex)" />
        <DownloadButton href={templateHref(activeId, 'html')} label="Print-ready HTML" />
      </div>
    </article>
  );
}

export function CvStandardsExplorer(): ReactElement {
  const [activeId, setActiveId] = useState<CanonicalArchetypeId>('americas_letter');

  return (
    <section id="cv-standards" aria-labelledby="cv-standards-heading" className="border-b border-border py-16 sm:py-20">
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