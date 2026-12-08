'use client';

import { ChevronDown, MapPin, Search } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

export type FeedPill = 'live' | 'all' | 'visa' | 'high_fit';

function pillClass(active: boolean): string {
  return active
    ? 'rounded-full border border-cobalt bg-cobalt-tint px-2.5 py-1 text-[11px] font-medium text-cobalt'
    : 'rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-border-strong hover:text-ink';
}

const FEED_PILLS: ReadonlyArray<{ id: FeedPill; label: string }> = [
  { id: 'live', label: 'Live Boards' },
  { id: 'all', label: 'All' },
  { id: 'visa', label: 'Visa Friendly' },
  { id: 'high_fit', label: '85%+ Fit' },
];

function useDismissLocationPopover(open: boolean, ref: React.RefObject<HTMLDivElement | null>, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, ref, close]);
}

function LocationPopoverPanel(props: { id: string; locations: string[]; onChange: (n: string[]) => void; onDone: () => void }): ReactElement {
  return (
    <div id={props.id} className="absolute start-0 end-0 top-full z-20 mt-1.5 rounded-xl border border-border-strong bg-surface p-3 shadow-lg">
      <GlobalLocationPicker selected={props.locations} onChange={props.onChange} label="Location filter" />
      <div className="mt-2.5 flex justify-end gap-2 border-t border-border pt-2">
        {props.locations.length > 0 ? <button type="button" onClick={() => props.onChange([])} className="rounded-md px-2 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink">Clear</button> : null}
        <button type="button" onClick={props.onDone} className="rounded-md bg-cobalt-btn px-2.5 py-1 text-[11px] font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">Done</button>
      </div>
    </div>
  );
}

export function FeedFiltersBar(props: {
  query: string; pill: FeedPill; locations: string[];
  onQuery: (value: string) => void; onPill: (value: FeedPill) => void; onLocations: (next: string[]) => void;
}): ReactElement {
  const [locationOpen, setLocationOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();
  useDismissLocationPopover(locationOpen, popoverRef, () => setLocationOpen(false));
  const locActive = locationOpen || props.locations.length > 0;
  const locLabel = props.locations.length > 0 ? `Location (${props.locations.length})` : 'Location';

  return (
    <div ref={popoverRef} className="relative space-y-2 border-b border-border pb-2.5">
      <div className="relative">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
        <input type="search" value={props.query} onChange={(e) => props.onQuery(e.target.value)} placeholder="Search title, company, skills" aria-label="Search jobs" className="w-full rounded-lg border border-border bg-canvas py-1.5 ps-8 pe-2.5 text-xs text-ink focus:border-cobalt focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cobalt" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Job feed filters">
        <button type="button" aria-expanded={locationOpen} aria-controls={popoverId} onClick={() => setLocationOpen((o) => !o)} className={`inline-flex items-center gap-1 ${pillClass(locActive)}`}>
          <MapPin className="size-3 shrink-0" aria-hidden="true" /><span>{locLabel}</span>
          <ChevronDown className={`size-3 shrink-0 transition-transform ${locationOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {FEED_PILLS.map((item) => (
          <button key={item.id} type="button" aria-pressed={props.pill === item.id} onClick={() => props.onPill(item.id)} className={pillClass(props.pill === item.id)}>{item.label}</button>
        ))}
      </div>
      {locationOpen ? <LocationPopoverPanel id={popoverId} locations={props.locations} onChange={props.onLocations} onDone={() => setLocationOpen(false)} /> : null}
    </div>
  );
}
