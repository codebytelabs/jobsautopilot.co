'use client';

import type { ProfileLoop } from '@ja/core/types';
import { Plus, Search } from 'lucide-react';
import type { ReactElement } from 'react';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

export interface PortalFilters {
  query: string;
  loopId: string;
  country: string;
  directOnly: boolean;
  visaOnly: boolean;
  source: 'all' | 'live' | 'sample';
}

interface PortalFilterBarProps {
  filters: PortalFilters;
  loops: readonly ProfileLoop[];
  resultCount: number;
  onChange: (next: PortalFilters) => void;
  onOpenImport: () => void;
}

function pillClass(isActive: boolean): string {
  return isActive
    ? 'rounded-full border border-cobalt bg-cobalt-tint px-2.5 py-1 text-xs font-medium text-cobalt transition-colors'
    : 'rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink';
}

function LoopPillsRow({
  loops,
  selectedLoopId,
  onSelect,
}: {
  loops: readonly ProfileLoop[];
  selectedLoopId: string;
  onSelect: (loopId: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role loop">
      <button type="button" onClick={() => onSelect('all')} aria-pressed={selectedLoopId === 'all'} className={pillClass(selectedLoopId === 'all')}>
        All Loops
      </button>
      {loops.map((loop) => (
        <button key={loop.id} type="button" onClick={() => onSelect(loop.id)} aria-pressed={selectedLoopId === loop.id} className={pillClass(selectedLoopId === loop.id)}>
          {loop.name}
        </button>
      ))}
    </div>
  );
}

const SOURCE_OPTIONS = [
  { value: 'all', label: 'All roles' },
  { value: 'live', label: '● Live roles' },
  { value: 'sample', label: 'Sample roles' },
] as const;

function SourcePillsRow({
  source,
  onSelect,
}: {
  source: PortalFilters['source'];
  onSelect: (source: PortalFilters['source']) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role source">
      {SOURCE_OPTIONS.map((opt) => (
        <button key={opt.value} type="button" onClick={() => onSelect(opt.value)} aria-pressed={source === opt.value} className={pillClass(source === opt.value)}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function PortalLocationFilter({
  selectedCountry,
  onSelect,
}: {
  selectedCountry: string;
  onSelect: (country: string) => void;
}): ReactElement {
  const selected = selectedCountry === 'all' ? [] : [selectedCountry];
  return (
    <div className="rounded-lg border border-border bg-canvas p-2.5">
      <GlobalLocationPicker
        single
        label="Filter by location"
        placeholder="Any country, macro-region, or hub city..."
        selected={selected}
        onChange={(next) => onSelect(next[0] ?? 'all')}
      />
      {selectedCountry !== 'all' ? (
        <button type="button" onClick={() => onSelect('all')} className="mt-2 text-xs font-medium text-cobalt hover:underline">
          Show all locations
        </button>
      ) : null}
    </div>
  );
}

function FilterControlsGroup({
  filters,
  resultCount,
  onChange,
  onOpenImport,
}: {
  filters: PortalFilters;
  resultCount: number;
  onChange: (next: PortalFilters) => void;
  onOpenImport: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
        <input type="checkbox" checked={filters.directOnly} onChange={(e) => onChange({ ...filters, directOnly: e.target.checked })} className="size-4 rounded border-border accent-cobalt" />
        <span>Direct Auto-Apply Ready</span>
      </label>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
        <input type="checkbox" checked={filters.visaOnly} onChange={(e) => onChange({ ...filters, visaOnly: e.target.checked })} className="size-4 rounded border-border accent-cobalt" />
        <span>Visa Friendly</span>
      </label>
      <span className="tabular-telemetry text-xs text-ink-tertiary">
        <bdi dir="ltr">{resultCount}</bdi> roles
      </span>
      <button type="button" onClick={onOpenImport} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
        <Plus className="size-3.5" aria-hidden="true" />
        <span>Paste Job URL</span>
      </button>
    </div>
  );
}

function SearchAndTogglesRow({
  filters,
  resultCount,
  onChange,
  onOpenImport,
}: {
  filters: PortalFilters;
  resultCount: number;
  onChange: (next: PortalFilters) => void;
  onOpenImport: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
        <input
          type="search"
          aria-label="Search jobs by title, company, or skill"
          placeholder="Search title, company, or skill..."
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          className="h-9 w-full rounded-md border border-border bg-canvas pe-3 ps-9 text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none"
        />
      </div>
      <FilterControlsGroup filters={filters} resultCount={resultCount} onChange={onChange} onOpenImport={onOpenImport} />
    </div>
  );
}

export function PortalFilterBar({
  filters,
  loops,
  resultCount,
  onChange,
  onOpenImport,
}: PortalFilterBarProps): ReactElement {
  return (
    <section aria-label="Jobs portal filters" className="space-y-3 rounded-lg border border-border bg-surface p-3.5">
      <SearchAndTogglesRow filters={filters} resultCount={resultCount} onChange={onChange} onOpenImport={onOpenImport} />
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <LoopPillsRow loops={loops} selectedLoopId={filters.loopId} onSelect={(loopId) => onChange({ ...filters, loopId })} />
        <SourcePillsRow source={filters.source} onSelect={(source) => onChange({ ...filters, source })} />
        <PortalLocationFilter selectedCountry={filters.country} onSelect={(country) => onChange({ ...filters, country })} />
      </div>
    </section>
  );
}
