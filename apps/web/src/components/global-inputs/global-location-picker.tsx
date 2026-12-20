'use client';

import { GLOBAL_MACRO_REGIONS, resolveIsoCountryName, searchGlobalLocations, type GlobalLocationOption } from '@ja/core/country';
import { Globe, MapPin, Plus, Search, X } from 'lucide-react';
import { useId, useMemo, useState, type KeyboardEvent, type ReactElement } from 'react';

export interface GlobalLocationPickerProps {
  selected: readonly string[];
  onChange: (next: string[]) => void;
  single?: boolean;
  label?: string;
  placeholder?: string;
}

const MACRO_SHORT_LABELS: Record<string, string> = {
  WORLDWIDE_REMOTE: 'Worldwide Remote', NORTH_AMERICA: 'Americas', LATAM: 'LATAM', UK_IRELAND: 'UK & Ireland',
  EUROPE_EEA: 'Europe', MENA_GCC: 'MENA', AFRICA: 'Africa', SOUTH_SE_ASIA: 'APAC / India & SEA',
  EAST_ASIA: 'East Asia', OCEANIA: 'Oceania',
};

function formatLocationLabel(value: string): string {
  const macro = MACRO_SHORT_LABELS[value];
  if (macro) return macro;
  if (/^[A-Za-z]{2,3}$/.test(value.trim())) {
    const code = value.trim().toUpperCase();
    const name = resolveIsoCountryName(value);
    return name !== code ? `${name} (${code})` : code;
  }
  return value;
}

function toggleSelection(selected: readonly string[], value: string, single: boolean): string[] {
  if (single) return selected.includes(value) ? [] : [value];
  return selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
}

function SelectedChips({ selected, onRemove }: { selected: readonly string[]; onRemove: (value: string) => void }): ReactElement | null {
  if (selected.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5" role="list" aria-label="Selected locations">
      {selected.map((item) => {
        const display = formatLocationLabel(item);
        return (
          <span key={item} role="listitem" className="inline-flex items-center gap-1 rounded-md border border-cobalt/40 bg-cobalt-tint px-2 py-1 text-xs font-medium text-cobalt">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span>{display}</span>
            <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${display}`} className="ms-0.5 rounded-sm p-0.5 text-cobalt/80 transition-colors hover:bg-cobalt/15 hover:text-cobalt">
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        );
      })}
    </div>
  );
}

function MacroRegionPills({ selected, onToggle }: { selected: readonly string[]; onToggle: (code: string) => void }): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Macro-region quick presets">
      {GLOBAL_MACRO_REGIONS.map((region) => {
        const active = selected.includes(region.code);
        return (
          <button
            key={region.code}
            type="button"
            title={region.label}
            aria-pressed={active}
            onClick={() => onToggle(region.code)}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${active ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink'}`}
          >
            {MACRO_SHORT_LABELS[region.code] ?? region.label}
          </button>
        );
      })}
    </div>
  );
}

function OptionRow({ opt, active, onSelect }: { opt: GlobalLocationOption; active: boolean; onSelect: (code: string) => void }): ReactElement {
  return (
    <li role="option" aria-selected={active}>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onSelect(opt.code)}
        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${active ? 'bg-cobalt-tint font-medium text-cobalt' : 'text-ink hover:bg-surface-subtle'}`}
      >
        <span className="truncate">{opt.label}</span>
        <span className="tabular-telemetry shrink-0 text-[11px] text-ink-tertiary">
          <bdi dir="ltr">{opt.kind === 'macro' ? 'Region' : opt.code}</bdi>
        </span>
      </button>
    </li>
  );
}

function LocationDropdown({ listboxId, options, selected, query, onSelect }: { listboxId: string; options: readonly GlobalLocationOption[]; selected: readonly string[]; query: string; onSelect: (value: string) => void }): ReactElement {
  const trimmed = query.trim();
  const hasExact = options.some((opt) => opt.code.toLowerCase() === trimmed.toLowerCase() || opt.label.toLowerCase() === trimmed.toLowerCase());
  return (
    <ul id={listboxId} role="listbox" className="absolute start-0 end-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-lg">
      {options.map((opt) => (
        <OptionRow key={`${opt.kind}-${opt.code}`} opt={opt} active={selected.includes(opt.code)} onSelect={onSelect} />
      ))}
      {trimmed.length > 0 && !hasExact && (
        <li role="option" aria-selected={false}>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onSelect(trimmed)} className="flex w-full items-center gap-1.5 rounded-md border-t border-border px-2.5 py-2 text-start text-xs font-medium text-cobalt hover:bg-cobalt-tint">
            <Plus className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Add &ldquo;{trimmed}&rdquo;</span>
          </button>
        </li>
      )}
    </ul>
  );
}

interface SearchInputProps {
  inputId: string;
  listboxId: string;
  placeholder: string;
  selected: readonly string[];
  onSelect: (value: string) => void;
}

function LocationSearchInput({ inputId, listboxId, placeholder, selected, onSelect }: SearchInputProps): ReactElement {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const options = useMemo(() => searchGlobalLocations(query), [query]);
  const choose = (val: string): void => { onSelect(val); setQuery(''); setIsOpen(false); };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') setIsOpen(false);
    if (event.key === 'Enter' && query.trim()) { event.preventDefault(); choose(options[0]?.code ?? query.trim()); }
  };

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsOpen(false); }}>
      <Search className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-ink-tertiary" aria-hidden="true" />
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        value={query}
        placeholder={placeholder}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
        onKeyDown={handleKeyDown}
        className="h-9 w-full rounded-md border border-border bg-canvas pe-3 ps-8 text-start text-xs text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none"
      />
      {isOpen && <LocationDropdown listboxId={listboxId} options={options} selected={selected} query={query} onSelect={choose} />}
    </div>
  );
}

export function GlobalLocationPicker({
  selected,
  onChange,
  single = false,
  label = 'Target Locations & Countries',
  placeholder = 'Search any of 249 countries, hub cities, or Remote...',
}: GlobalLocationPickerProps): ReactElement {
  const inputId = useId();
  const listboxId = useId();
  const handleSelect = (value: string): void => {
    const clean = value.trim();
    if (clean) onChange(toggleSelection(selected, clean, single));
  };

  return (
    <div className="space-y-2.5">
      <label htmlFor={inputId} className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
        <Globe className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>{label}</span>
      </label>
      <SelectedChips selected={selected} onRemove={(item) => onChange(selected.filter((v) => v !== item))} />
      <MacroRegionPills selected={selected} onToggle={handleSelect} />
      <LocationSearchInput inputId={inputId} listboxId={listboxId} placeholder={placeholder} selected={selected} onSelect={handleSelect} />
    </div>
  );
}
