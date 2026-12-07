'use client';

import { Search } from 'lucide-react';
import type { ReactElement } from 'react';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

export type FeedPill = 'live' | 'all' | 'visa' | 'high_fit';

function pillClass(active: boolean): string {
  return active
    ? 'rounded-full border border-cobalt bg-cobalt-tint px-2.5 py-1 text-[11px] font-medium text-cobalt'
    : 'rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-border-strong hover:text-ink';
}

export function FeedFiltersBar(props: {
  query: string;
  pill: FeedPill;
  locations: string[];
  onQuery: (value: string) => void;
  onPill: (value: FeedPill) => void;
  onLocations: (next: string[]) => void;
}): ReactElement {
  const pills: ReadonlyArray<{ id: FeedPill; label: string }> = [
    { id: 'live', label: 'Live Boards' },
    { id: 'all', label: 'All' },
    { id: 'visa', label: 'Visa Friendly' },
    { id: 'high_fit', label: '85%+ Fit' },
  ];
  return (
    <div className="space-y-2 border-b border-border pb-3">
      <div className="relative">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
        <input
          type="search"
          value={props.query}
          onChange={(e) => props.onQuery(e.target.value)}
          placeholder="Search title, company, skills"
          aria-label="Search jobs"
          className="w-full rounded-lg border border-border bg-canvas py-1.5 ps-8 pe-2.5 text-xs text-ink focus:border-cobalt focus:outline-none"
        />
      </div>
      <GlobalLocationPicker selected={props.locations} onChange={props.onLocations} label="Location filter" />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Job feed filters">
        {pills.map((item) => (
          <button key={item.id} type="button" aria-pressed={props.pill === item.id} onClick={() => props.onPill(item.id)} className={pillClass(props.pill === item.id)}>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
