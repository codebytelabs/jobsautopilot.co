'use client';

import { resolveIsoCountryName } from '@ja/core/country';
import type { CountryWorkAuthAttestation, WorkArrangement } from '@ja/core/types';
import { ShieldCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { CurrencySelector } from '../global-inputs/currency-selector';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';
import { filterAttestableIso2Countries } from './onboarding-draft';

export interface WorkAuthEntryPatch {
  authorizedNow: boolean | null;
  needsSponsorship: boolean | null;
}

export interface StepRegionsCompProps {
  selectedCountries: string[];
  currencyCode: string;
  workModes: WorkArrangement[];
  salaryInput: string;
  salaryError: string | null;
  visaSponsorshipNeeded: boolean;
  noticePeriod: string;
  workAuthorizationSummary: string;
  workAuthByCountry?: Record<string, CountryWorkAuthAttestation>;
  onChangeLocations: (locations: string[]) => void;
  onChangeCurrency: (code: string) => void;
  onToggleWorkMode: (mode: WorkArrangement) => void;
  onChangeSalaryInput: (raw: string) => void;
  onToggleVisa: () => void;
  onChangeNoticePeriod: (value: string) => void;
  onChangeWorkAuthorization: (value: string) => void;
  onChangeWorkAuthCountry?: (iso2: string, patch: WorkAuthEntryPatch | null) => void;
}

const WORK_MODE_OPTIONS: ReadonlyArray<{ value: WorkArrangement; label: string }> = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-Site' },
];

function WorkModeSelector({ workModes, onToggleWorkMode }: { workModes: WorkArrangement[]; onToggleWorkMode: (mode: WorkArrangement) => void }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <span className="mb-3 block text-xs font-medium text-ink-secondary">Work modes</span>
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

function CompensationCard({ currencyCode, salaryInput, salaryError, onChangeSalaryInput }: Pick<StepRegionsCompProps, 'currencyCode' | 'salaryInput' | 'salaryError' | 'onChangeSalaryInput'>): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <label htmlFor="min-salary" className="mb-2 block text-xs font-medium text-ink-secondary">Minimum annual compensation</label>
      <div className={`flex items-center gap-2 rounded-lg border bg-canvas px-3 py-2 ${salaryError ? 'border-crimson' : 'border-border focus-within:border-cobalt'}`}>
        <span className="text-sm text-ink-tertiary">{currencyCode}</span>
        <input
          id="min-salary"
          type="text"
          inputMode="decimal"
          value={salaryInput}
          aria-invalid={Boolean(salaryError)}
          aria-describedby={salaryError ? 'min-salary-error' : undefined}
          onChange={(e) => onChangeSalaryInput(e.target.value)}
          className="tabular-telemetry w-full rounded bg-transparent text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        />
      </div>
      {salaryError ? (
        <p id="min-salary-error" role="alert" className="mt-1.5 text-xs font-medium text-crimson">
          {salaryError}
        </p>
      ) : null}
    </div>
  );
}

function AnswerVaultQuickFields({ noticePeriod, workAuthorizationSummary, onChangeNoticePeriod, onChangeWorkAuthorization }: Pick<StepRegionsCompProps, 'noticePeriod' | 'workAuthorizationSummary' | 'onChangeNoticePeriod' | 'onChangeWorkAuthorization'>): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <span className="mb-3 block text-xs font-medium text-ink-secondary">Answer vault (screening defaults)</span>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="notice-period" className="mb-1 block text-xs text-ink-secondary">Notice period</label>
          <input id="notice-period" value={noticePeriod} onChange={(e) => onChangeNoticePeriod(e.target.value)} placeholder="e.g. 4 weeks" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink focus:border-cobalt focus:outline-none" />
        </div>
        <div>
          <label htmlFor="work-auth-summary" className="mb-1 block text-xs text-ink-secondary">Work authorization summary</label>
          <input id="work-auth-summary" value={workAuthorizationSummary} onChange={(e) => onChangeWorkAuthorization(e.target.value)} placeholder="e.g. US citizen · open to relocation" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink focus:border-cobalt focus:outline-none" />
        </div>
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
      <button type="button" role="switch" aria-checked={visaSponsorshipNeeded} aria-labelledby="visa-toggle-label" onClick={onToggleVisa} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${visaSponsorshipNeeded ? 'border-emerald/40 bg-emerald-tint text-emerald' : 'border-border bg-surface-subtle text-ink-tertiary'}`}>
        {visaSponsorshipNeeded ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

function boolToSelect(value: boolean | null | undefined): string {
  if (value === true) return 'yes';
  if (value === false) return 'no';
  return 'unset';
}

function selectToBool(value: string): boolean | null {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
}

function CountryAuthRow({ iso2, entry, onChange }: { iso2: string; entry?: CountryWorkAuthAttestation | undefined; onChange: (patch: WorkAuthEntryPatch | null) => void }): ReactElement {
  const name = resolveIsoCountryName(iso2);
  const label = name !== iso2 ? `${name} (${iso2})` : iso2;
  const authVal = entry?.authorizedNow ?? null;
  const sponsorVal = entry?.needsSponsorship ?? null;
  const update = (nextAuth: boolean | null, nextSponsor: boolean | null): void => {
    onChange(nextAuth === null && nextSponsor === null ? null : { authorizedNow: nextAuth, needsSponsorship: nextSponsor });
  };
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface-subtle p-2.5 sm:grid-cols-3 sm:items-center">
      <span className="text-xs font-semibold text-ink">{label}</span>
      <label className="text-[11px] text-ink-secondary">
        <span className="mb-0.5 block">Authorized in {iso2}?</span>
        <select aria-label={`Authorized to work in ${iso2}`} value={boolToSelect(authVal)} onChange={(e) => update(selectToBool(e.target.value), sponsorVal)} className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-xs text-ink">
          <option value="unset">Not set</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>
      <label className="text-[11px] text-ink-secondary">
        <span className="mb-0.5 block">Needs sponsorship in {iso2}?</span>
        <select aria-label={`Requires visa sponsorship in ${iso2}`} value={boolToSelect(sponsorVal)} onChange={(e) => update(authVal, selectToBool(e.target.value))} className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-xs text-ink">
          <option value="unset">Not set</option>
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
      </label>
    </div>
  );
}

function CountryWorkAuthCard({ selectedCountries, workAuthByCountry, onChangeWorkAuthCountry }: { selectedCountries: string[]; workAuthByCountry: Record<string, CountryWorkAuthAttestation>; onChangeWorkAuthCountry: (iso2: string, patch: WorkAuthEntryPatch | null) => void }): ReactElement | null {
  const isoCountries = filterAttestableIso2Countries(selectedCountries);
  if (isoCountries.length === 0) return null;
  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-surface p-4">
      <div>
        <span className="block text-xs font-medium text-ink">Work authorization by country (explicit attestation)</span>
        <p className="mt-0.5 text-[11px] text-ink-tertiary">Only countries you explicitly set are saved to your Answer Vault. Unset countries will ask you before applying.</p>
      </div>
      <div className="space-y-2">
        {isoCountries.map((iso2) => (
          <CountryAuthRow key={iso2} iso2={iso2} entry={workAuthByCountry[iso2]} onChange={(patch) => onChangeWorkAuthCountry(iso2, patch)} />
        ))}
      </div>
    </div>
  );
}

export function StepRegionsComp(props: StepRegionsCompProps): ReactElement {
  return (
    <section aria-labelledby="step-regions-heading" className="space-y-4">
      <div>
        <h2 id="step-regions-heading" className="text-lg font-semibold tracking-tight text-ink">3. Regions, Work Mode &amp; Comp</h2>
        <p className="text-sm text-ink-secondary">Search all 249 countries, macro-regions, and custom cities — CV archetypes adapt automatically.</p>
      </div>
      <GlobalLocationPicker selected={props.selectedCountries} onChange={props.onChangeLocations} label="Target countries, regions & hubs" />
      <WorkModeSelector workModes={props.workModes} onToggleWorkMode={props.onToggleWorkMode} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CompensationCard currencyCode={props.currencyCode} salaryInput={props.salaryInput} salaryError={props.salaryError} onChangeSalaryInput={props.onChangeSalaryInput} />
        <CurrencySelector value={props.currencyCode} onChange={props.onChangeCurrency} />
      </div>
      <VisaToggleCard visaSponsorshipNeeded={props.visaSponsorshipNeeded} onToggleVisa={props.onToggleVisa} />
      {props.onChangeWorkAuthCountry ? (
        <CountryWorkAuthCard selectedCountries={props.selectedCountries} workAuthByCountry={props.workAuthByCountry ?? {}} onChangeWorkAuthCountry={props.onChangeWorkAuthCountry} />
      ) : null}
      <AnswerVaultQuickFields noticePeriod={props.noticePeriod} workAuthorizationSummary={props.workAuthorizationSummary} onChangeNoticePeriod={props.onChangeNoticePeriod} onChangeWorkAuthorization={props.onChangeWorkAuthorization} />
    </section>
  );
}
