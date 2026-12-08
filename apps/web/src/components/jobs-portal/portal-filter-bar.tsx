'use client';

import type { ProfileLoop } from '@ja/core/types';
import { Building2, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import type { IndustryVertical, LiveAtsProvider, LiveJobsResponse } from '../../lib/jobs/live-types';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

export interface PortalFilters {
  query: string;
  loopId: string;
  country: string;
  directOnly: boolean;
  visaOnly: boolean;
  source: 'all' | 'live' | 'sample';
}

export interface PortalFilterBarProps {
  filters: PortalFilters;
  loops: readonly ProfileLoop[];
  resultCount: number;
  onChange: (next: PortalFilters) => void;
  onOpenImport: () => void;
  onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined;
}

const VERTICAL_OPTIONS: readonly { value: IndustryVertical; label: string }[] = [
  { value: 'all', label: 'All Industries' }, { value: 'software_ai', label: 'Software & AI' },
  { value: 'finance_fintech', label: 'Finance & FinTech' }, { value: 'product_design', label: 'Product & Design' },
  { value: 'marketing_media', label: 'Marketing & Media' }, { value: 'operations_logistics', label: 'Operations' },
  { value: 'healthcare_biotech', label: 'Healthcare' }, { value: 'climate_energy', label: 'Climate' },
  { value: 'global_remote', label: 'Global Remote' },
];
const PROVIDERS: readonly LiveAtsProvider[] = ['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters', 'Recruitee'];
const SOURCE_OPTIONS = [{ value: 'all', label: 'All roles' }, { value: 'live', label: 'Live roles' }, { value: 'sample', label: 'Sample roles' }] as const;

function pillClass(isActive: boolean): string {
  return isActive
    ? 'rounded-full border border-cobalt bg-cobalt-tint px-2.5 py-1 text-xs font-medium text-cobalt transition-colors'
    : 'rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink';
}

async function fetchLiveWithFilter(
  vertical: IndustryVertical,
  customSpec: string | null,
  onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined,
): Promise<LiveJobsResponse | null> {
  const params = new URLSearchParams();
  if (vertical !== 'all') params.set('vertical', vertical);
  if (customSpec) params.set('custom', customSpec);
  const qs = params.toString();
  const res = await fetch(`/api/public/jobs/live${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const data = (await res.json()) as LiveJobsResponse;
  onLiveFeedReload?.(data);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ja:live-filter-change', { detail: { vertical, custom: customSpec, response: data } }));
  }
  return data;
}

function LoopAndSourcePills({ filters, loops, onChange }: { filters: PortalFilters; loops: readonly ProfileLoop[]; onChange: (next: PortalFilters) => void }): ReactElement {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role loop">
        <button type="button" onClick={() => onChange({ ...filters, loopId: 'all' })} aria-pressed={filters.loopId === 'all'} className={pillClass(filters.loopId === 'all')}>
          All Loops
        </button>
        {loops.map((loop) => (
          <button key={loop.id} type="button" onClick={() => onChange({ ...filters, loopId: loop.id })} aria-pressed={filters.loopId === loop.id} className={pillClass(filters.loopId === loop.id)}>
            {loop.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role source">
        {SOURCE_OPTIONS.map((opt) => (
          <button key={opt.value} type="button" onClick={() => onChange({ ...filters, source: opt.value })} aria-pressed={filters.source === opt.value} className={pillClass(filters.source === opt.value)}>
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

async function trackCompanyBoard(
  vertical: IndustryVertical, provider: LiveAtsProvider, slug: string, company: string,
  onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined,
): Promise<string> {
  const cleanCompany = company.trim() || slug.trim();
  try {
    const data = await fetchLiveWithFilter(vertical, `${provider.toLowerCase()}:${slug.trim()}:${cleanCompany}`, onLiveFeedReload);
    const count = Array.isArray(data?.jobs) ? data.jobs.length : 0;
    return data ? `Tracked ${cleanCompany}: ${count} live roles found` : `Could not reach ${cleanCompany} board.`;
  } catch {
    return `Failed to sync ${cleanCompany} board.`;
  }
}

function TrackBoardPopover(props: {
  vertical: IndustryVertical;
  onClose: () => void;
  onFeedback: (msg: string) => void;
  onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined;
}): ReactElement {
  const [provider, setProvider] = useState<LiveAtsProvider>('Greenhouse');
  const [slug, setSlug] = useState('');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!slug.trim()) return;
    setBusy(true);
    props.onFeedback(await trackCompanyBoard(props.vertical, provider, slug, company, props.onLiveFeedReload));
    setBusy(false);
    props.onClose();
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-border-strong bg-canvas p-2.5 shadow-lg">
      <label className="text-[11px] font-medium text-ink-secondary">
        ATS
        <select value={provider} onChange={(e) => setProvider(e.target.value as LiveAtsProvider)} className="mt-1 block h-8 rounded-md border border-border bg-surface px-2 text-xs text-ink">
          {PROVIDERS.map((p) => (<option key={p} value={p}>{p}</option>))}
        </select>
      </label>
      <label className="text-[11px] font-medium text-ink-secondary">
        Board Slug
        <input type="text" required placeholder="stripe" value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1 block h-8 w-28 rounded-md border border-border bg-surface px-2 text-xs text-ink" />
      </label>
      <label className="text-[11px] font-medium text-ink-secondary">
        Company
        <input type="text" placeholder="Stripe" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 block h-8 w-28 rounded-md border border-border bg-surface px-2 text-xs text-ink" />
      </label>
      <button type="submit" disabled={busy || !slug.trim()} className="h-8 rounded-md bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50">{busy ? 'Tracking...' : 'Track'}</button>
      <button type="button" onClick={props.onClose} className="h-8 rounded-md border border-border px-2.5 text-xs text-ink-secondary hover:text-ink">Cancel</button>
    </form>
  );
}

function LiveIndustryControls({ onLiveFeedReload }: { onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined }): ReactElement {
  const [vertical, setVertical] = useState<IndustryVertical>('all');
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleVerticalChange(next: IndustryVertical): Promise<void> {
    setVertical(next);
    try {
      const data = await fetchLiveWithFilter(next, null, onLiveFeedReload);
      if (data && Array.isArray(data.jobs)) {
        const label = VERTICAL_OPTIONS.find((o) => o.value === next)?.label ?? 'All Industries';
        setFeedback(`${label}: ${data.jobs.length} live roles`);
      }
    } catch {
      setFeedback('Could not filter live boards.');
    }
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
          <span>Industry</span>
          <select aria-label="Industry vertical" value={vertical} onChange={(e) => void handleVerticalChange(e.target.value as IndustryVertical)} className="h-8 rounded-md border border-border bg-canvas px-2 text-xs text-ink focus:border-cobalt focus:outline-none">
            {VERTICAL_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </select>
        </label>
        <button type="button" aria-expanded={popoverOpen} onClick={() => setPopoverOpen((prev) => !prev)} className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 text-xs font-medium text-ink hover:border-cobalt">
          <Building2 className="size-3.5 text-cobalt" aria-hidden="true" />
          <span>+ Track Company Board</span>
        </button>
        {feedback ? <span className="tabular-telemetry text-[11px] font-medium text-emerald">{feedback}</span> : null}
      </div>
      {popoverOpen ? <TrackBoardPopover vertical={vertical} onClose={() => setPopoverOpen(false)} onFeedback={setFeedback} onLiveFeedReload={onLiveFeedReload} /> : null}
    </div>
  );
}

function ExpandedFiltersDrawer({
  filters,
  loops,
  onChange,
  onLiveFeedReload,
}: {
  filters: PortalFilters;
  loops: readonly ProfileLoop[];
  onChange: (next: PortalFilters) => void;
  onLiveFeedReload?: ((response: LiveJobsResponse) => void) | undefined;
}): ReactElement {
  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LoopAndSourcePills filters={filters} loops={loops} onChange={onChange} />
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
            <input type="checkbox" checked={filters.directOnly} onChange={(e) => onChange({ ...filters, directOnly: e.target.checked })} className="size-4 rounded border-border accent-cobalt" />
            <span>Direct Apply Ready</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
            <input type="checkbox" checked={filters.visaOnly} onChange={(e) => onChange({ ...filters, visaOnly: e.target.checked })} className="size-4 rounded border-border accent-cobalt" />
            <span>Visa Friendly</span>
          </label>
        </div>
      </div>
      <LiveIndustryControls onLiveFeedReload={onLiveFeedReload} />
      <div className="rounded-lg border border-border bg-canvas p-2.5">
        <GlobalLocationPicker single label="Filter by location" placeholder="Any country, macro-region, or hub city..." selected={filters.country === 'all' ? [] : [filters.country]} onChange={(next) => onChange({ ...filters, country: next[0] ?? 'all' })} />
        {filters.country !== 'all' ? (<button type="button" onClick={() => onChange({ ...filters, country: 'all' })} className="mt-2 text-xs font-medium text-cobalt hover:underline">Show all locations</button>) : null}
      </div>
    </div>
  );
}

function PortalFilterPrimaryRow(props: {
  filters: PortalFilters; loops: readonly ProfileLoop[]; vertical: IndustryVertical;
  filtersOpen: boolean; activeExtras: number; resultCount: number;
  onChange: (next: PortalFilters) => void; onVertical: (next: IndustryVertical) => void;
  onToggleFilters: () => void; onOpenImport: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
        <input type="search" aria-label="Search jobs by title, company, or skill" placeholder="Search title, company, or skill..." value={props.filters.query} onChange={(e) => props.onChange({ ...props.filters, query: e.target.value })} className="h-9 w-full rounded-md border border-border bg-canvas pe-3 ps-9 text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt" />
      </div>
      <select aria-label="Filter by role loop" value={props.filters.loopId} onChange={(e) => props.onChange({ ...props.filters, loopId: e.target.value })} className="h-9 rounded-md border border-border bg-canvas px-2.5 text-xs font-medium text-ink focus:border-cobalt focus:outline-none">
        <option value="all">All Loops</option>
        {props.loops.map((loop) => (<option key={loop.id} value={loop.id}>{loop.name}</option>))}
      </select>
      <select aria-label="Industry vertical" value={props.vertical} onChange={(e) => props.onVertical(e.target.value as IndustryVertical)} className="h-9 rounded-md border border-border bg-canvas px-2.5 text-xs font-medium text-ink focus:border-cobalt focus:outline-none">
        {VERTICAL_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
      </select>
      <button type="button" aria-expanded={props.filtersOpen} onClick={props.onToggleFilters} className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${props.activeExtras > 0 || props.filtersOpen ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-canvas text-ink-secondary hover:text-ink'}`}>
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        <span>Filters{props.activeExtras > 0 ? ` (${props.activeExtras})` : ''}</span>
      </button>
      <span className="tabular-telemetry text-xs text-ink-tertiary"><bdi dir="ltr">{props.resultCount}</bdi> shown</span>
      <button type="button" onClick={props.onOpenImport} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
        <Plus className="size-3.5" aria-hidden="true" /><span>Paste Job URL</span>
      </button>
    </div>
  );
}

export function PortalFilterBar({ filters, loops, resultCount, onChange, onOpenImport, onLiveFeedReload }: PortalFilterBarProps): ReactElement {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [vertical, setVertical] = useState<IndustryVertical>('all');
  const [verticalStatus, setVerticalStatus] = useState<string | null>(null);
  const activeExtras = (filters.country !== 'all' ? 1 : 0) + (filters.directOnly ? 1 : 0) + (filters.visaOnly ? 1 : 0) + (filters.source !== 'all' ? 1 : 0);

  async function handleVerticalSelect(next: IndustryVertical): Promise<void> {
    setVertical(next);
    try {
      const data = await fetchLiveWithFilter(next, null, onLiveFeedReload);
      if (data && Array.isArray(data.jobs)) {
        const label = VERTICAL_OPTIONS.find((o) => o.value === next)?.label ?? 'All Industries';
        setVerticalStatus(`${label}: ${data.jobs.length} live`);
      }
    } catch {
      setVerticalStatus('Could not filter live boards.');
    }
  }

  return (
    <section aria-label="Jobs portal filters" className="space-y-2.5 rounded-lg border border-border bg-surface p-3">
      <PortalFilterPrimaryRow filters={filters} loops={loops} vertical={vertical} filtersOpen={filtersOpen} activeExtras={activeExtras} resultCount={resultCount} onChange={onChange} onVertical={(n) => void handleVerticalSelect(n)} onToggleFilters={() => setFiltersOpen((p) => !p)} onOpenImport={onOpenImport} />
      {verticalStatus ? <p className="tabular-telemetry text-[11px] font-medium text-emerald">{verticalStatus}</p> : null}
      {filtersOpen ? <ExpandedFiltersDrawer filters={filters} loops={loops} onChange={onChange} onLiveFeedReload={onLiveFeedReload} /> : null}
    </section>
  );
}
