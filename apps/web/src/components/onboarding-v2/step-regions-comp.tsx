'use client';

import { Globe, ShieldCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import type { WorkArrangement } from '@ja/core/types';

export interface StepRegionsCompProps {
  selectedCountries: string[];
  workModes: WorkArrangement[];
  minSalaryUsd: number;
  visaSponsorshipNeeded: boolean;
  onToggleCountry: (code: string) => void;
  onToggleWorkMode: (mode: WorkArrangement) => void;
  onChangeSalary: (value: number) => void;
  onToggleVisa: () => void;
}

const COUNTRY_CHIPS: readonly string[] = ['US', 'UK', 'NL', 'DE', 'SG', 'UAE', 'IN', 'AU', 'Remote'];
const WORK_MODE_OPTIONS: ReadonlyArray<{ value: WorkArrangement; label: string }> = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-Site' },
];

function CountryChipGrid({ selectedCountries, onToggleCountry }: { selectedCountries: string[]; onToggleCountry: (code: string) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-ink-secondary">
        <Globe className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
        <span>Target Countries &amp; Hubs (select 1 or more)</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {COUNTRY_CHIPS.map((code) => {
          const isSelected = selectedCountries.includes(code);
          return (
            <button key={code} type="button" aria-pressed={isSelected} onClick={() => onToggleCountry(code)} className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${isSelected ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
              {code}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WorkModeSelector({ workModes, onToggleWorkMode }: { workModes: WorkArrangement[]; onToggleWorkMode: (mode: WorkArrangement) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <span className="mb-3 block text-xs font-medium text-ink-secondary">Work Modes</span>
      <div className="flex flex-wrap gap-2">
        {WORK_MODE_OPTIONS.map((option) => {
          const isActive = workModes.includes(option.value);
          return (
            <button key={option.value} type="button" aria-pressed={isActive} onClick={() => onToggleWorkMode(option.value)} className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${isActive ? 'border-emerald/50 bg-emerald-tint text-emerald' : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SalaryInputCard({ minSalaryUsd, onChangeSalary }: { minSalaryUsd: number; onChangeSalary: (value: number) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <label htmlFor="min-salary-usd" className="mb-2 block text-xs font-medium text-ink-secondary">Minimum Annual Salary (USD)</label>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-3 py-2 focus-within:border-cobalt">
        <span className="tabular-telemetry text-sm text-ink-tertiary">$</span>
        <input id="min-salary-usd" type="number" min={0} step={5000} value={minSalaryUsd} onChange={(e) => onChangeSalary(Math.max(0, Number(e.target.value) || 0))} className="tabular-telemetry w-full bg-transparent text-sm text-ink focus:outline-none" />
        <span className="text-xs text-ink-tertiary">USD</span>
      </div>
    </div>
  );
}

function VisaToggleCard({ visaSponsorshipNeeded, onToggleVisa }: { visaSponsorshipNeeded: boolean; onToggleVisa: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
        <span id="visa-toggle-label" className="text-xs font-medium text-ink">Prioritize visa-sponsoring employers when needed</span>
      </div>
      <button type="button" role="switch" aria-checked={visaSponsorshipNeeded} aria-labelledby="visa-toggle-label" onClick={onToggleVisa} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${visaSponsorshipNeeded ? 'border-emerald/40 bg-emerald-tint text-emerald' : 'border-border bg-surface-subtle text-ink-tertiary'}`}>
        {visaSponsorshipNeeded ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

export function StepRegionsComp(props: StepRegionsCompProps): ReactElement {
  return (
    <section aria-labelledby="step-regions-heading" className="space-y-4">
      <div>
        <h2 id="step-regions-heading" className="text-lg font-semibold tracking-tight text-ink">3. Regions, Work Mode &amp; Comp</h2>
        <p className="text-sm text-ink-secondary">Global Regions (US, UK, EU, SG, UAE, IN, AU, Remote) with automatic Local CV Formatting.</p>
      </div>
      <CountryChipGrid selectedCountries={props.selectedCountries} onToggleCountry={props.onToggleCountry} />
      <WorkModeSelector workModes={props.workModes} onToggleWorkMode={props.onToggleWorkMode} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SalaryInputCard minSalaryUsd={props.minSalaryUsd} onChangeSalary={props.onChangeSalary} />
        <VisaToggleCard visaSponsorshipNeeded={props.visaSponsorshipNeeded} onToggleVisa={props.onToggleVisa} />
      </div>
    </section>
  );
}
