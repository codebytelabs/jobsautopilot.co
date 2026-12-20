'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import {
  CURRENCIES,
  compareOffers,
  yearlyNetEstimate,
  type OfferCurrency,
  type OfferInputs,
  type OfferNetRow,
} from './offer-math';

const BLANK_OFFER: OfferInputs = { currency: 'USD', base: 0, bonus: 0, signOn: 0, rsu4yr: 0 };
const SAMPLE_OFFERS: readonly OfferInputs[] = [
  { currency: 'USD', base: 120_000, bonus: 10_000, signOn: 15_000, rsu4yr: 80_000 },
  { currency: 'SGD', base: 120_000, bonus: 10_000, signOn: 15_000, rsu4yr: 80_000 },
];

export function OfferCalculator(): ReactElement {
  const [slots, setSlots] = useState<OfferInputs[]>(() => SAMPLE_OFFERS.map((o) => ({ ...o })));
  const [usingSamples, setUsingSamples] = useState(true);
  const rows = useMemo(() => compareOffers(slots), [slots]);
  const addOffer = (): void => { setSlots((prev) => [...prev, { ...BLANK_OFFER }]); };
  const clearSamples = (): void => { setSlots([]); setUsingSamples(false); };
  const loadSamples = (): void => { setSlots(SAMPLE_OFFERS.map((o) => ({ ...o }))); setUsingSamples(true); };

  return (
    <section className="space-y-6">
      <OfferSectionHeader count={slots.length} onAdd={addOffer} />
      {usingSamples && slots.length > 0 ? <SampleOffersBanner onClear={clearSamples} /> : null}
      {slots.length === 0 ? (
        <EmptyOffersState onAdd={addOffer} onLoadSamples={loadSamples} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {slots.map((slot, index) => (
              <OfferRow
                key={`offer-${index}`}
                index={index}
                canRemove={slots.length > 0}
                slot={slot}
                onChange={(next) => { setUsingSamples(false); replaceSlot(setSlots, index, next); }}
                onRemove={() => removeSlot(setSlots, index)}
              />
            ))}
          </div>
          <ComparisonLedger rows={rows} />
        </>
      )}
    </section>
  );
}

function SampleOffersBanner({ onClear }: { onClear: () => void }): ReactElement {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-border bg-amber-tint px-4 py-3 text-xs text-amber">
      <p className="font-medium">Sample example offers — replace with your real offers or clear</p>
      <button type="button" onClick={onClear} className="rounded-lg border border-amber-border bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:border-border-strong">
        Clear sample offers
      </button>
    </div>
  );
}

function EmptyOffersState({ onAdd, onLoadSamples }: { onAdd: () => void; onLoadSamples: () => void }): ReactElement {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface-subtle px-6 py-10 text-center">
      <p className="text-sm text-ink-secondary">No offers added yet. Enter your real offer numbers or load a sample comparison.</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={onAdd} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cobalt-btn px-3.5 py-1.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add offer</span>
        </button>
        <button type="button" onClick={onLoadSamples} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-border-strong">
          Load sample comparison
        </button>
      </div>
    </div>
  );
}

function OfferSectionHeader({ count, onAdd }: { count: number; onAdd: () => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-serif text-xl font-medium text-ink">Offer comparison</h2>
          <span className="inline-flex items-center rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-semibold text-amber">
            ESTIMATE
          </span>
        </div>
        <p className="text-sm text-ink-secondary">
          Up to <bdi dir="ltr" className="tabular-telemetry">3</bdi> offers. RSU vests evenly over{' '}
          <bdi dir="ltr" className="tabular-telemetry">4</bdi> years.
        </p>
      </div>
      {count < 3 ? (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add offer</span>
        </button>
      ) : null}
    </div>
  );
}

type RowProps = {
  index: number;
  canRemove: boolean;
  slot: OfferInputs;
  onChange: (next: OfferInputs) => void;
  onRemove: () => void;
};

function OfferRow({ index, canRemove, slot, onChange, onRemove }: RowProps): ReactElement {
  const estimate = yearlyNetEstimate(slot);
  return (
    <fieldset className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-surface p-5">
      <OfferRowHeader index={index} canRemove={canRemove} onRemove={onRemove} />
      <OfferFieldsGrid slot={slot} onChange={onChange} />
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <span className="text-ink-secondary">Annual net</span>
        <span className="font-semibold text-emerald">
          <bdi dir="ltr" className="tabular-telemetry">
            {estimate.currency} {estimate.annualNetEstimate.toLocaleString()}
          </bdi>
        </span>
      </div>
    </fieldset>
  );
}

function OfferRowHeader({ index, canRemove, onRemove }: { index: number; canRemove: boolean; onRemove: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
      <legend className="text-sm font-semibold text-ink">
        Offer <bdi dir="ltr" className="tabular-telemetry">#{index + 1}</bdi>
      </legend>
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-semibold text-amber">
          ESTIMATE
        </span>
        {canRemove ? (
          <button
            type="button"
            aria-label={`Remove offer ${index + 1}`}
            onClick={onRemove}
            className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-canvas text-ink-secondary transition-colors hover:border-crimson-border hover:text-crimson"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function OfferFieldsGrid({ slot, onChange }: { slot: OfferInputs; onChange: (next: OfferInputs) => void }): ReactElement {
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-ink-secondary">
        Currency
        <select
          className="mt-1 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink"
          value={slot.currency}
          onChange={(e) => onChange({ ...slot, currency: e.target.value as OfferCurrency })}
        >
          {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Base" value={slot.base} onChange={(base) => onChange({ ...slot, base })} />
        <NumberField label="Bonus" value={slot.bonus} onChange={(bonus) => onChange({ ...slot, bonus })} />
        <NumberField label="Sign-on" value={slot.signOn} onChange={(signOn) => onChange({ ...slot, signOn })} />
        <NumberField label="4-yr RSU total" value={slot.rsu4yr} onChange={(rsu4yr) => onChange({ ...slot, rsu4yr })} />
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }): ReactElement {
  return (
    <label className="block text-xs font-medium text-ink-secondary">
      {label}
      <input
        type="number"
        className="tabular-telemetry mt-1 w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-sm text-ink"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        min={0}
        step={1000}
      />
    </label>
  );
}

function ComparisonLedger({ rows }: { rows: OfferNetRow[] }): ReactElement {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-lg font-medium text-ink">Annualized compensation ledger</h3>
        <span className="inline-flex items-center rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-semibold text-amber">
          ESTIMATE TAX &amp; CPF
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-ink-tertiary">
              <th className="py-2.5 pe-4 text-start">Slot</th>
              <th className="py-2.5 pe-4 text-start">Currency</th>
              <th className="py-2.5 pe-4 text-start">Gross (ESTIMATE)</th>
              <th className="py-2.5 pe-4 text-start">Deduction model</th>
              <th className="py-2.5 text-end">Net (ESTIMATE)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => <OfferComparisonRow key={`${row.currency}-${index}`} row={row} index={index} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OfferComparisonRow({ row, index }: { row: OfferNetRow; index: number }): ReactElement {
  const taxNote = row.incomeTaxEstimateLabel.replaceAll('_', ' ');
  const cpfNote = row.cpfEmployeeEstimateLabel !== 'none' ? row.cpfEmployeeEstimateLabel.replaceAll('_', ' ') : null;

  return (
    <tr className="border-b border-border/60 last:border-b-0">
      <td className="py-3 pe-4 text-xs font-medium text-ink-secondary">
        <bdi dir="ltr" className="tabular-telemetry">#{index + 1}</bdi>
      </td>
      <td className="py-3 pe-4 font-medium text-ink">
        <bdi dir="ltr" className="tabular-telemetry">{row.currency}</bdi>
      </td>
      <td className="py-3 pe-4 text-ink">
        <bdi dir="ltr" className="tabular-telemetry">{row.annualGrossEstimate.toLocaleString()}</bdi>
      </td>
      <td className="py-3 pe-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-amber-border bg-amber-tint px-2 py-0.5 text-[11px] font-medium text-amber">{taxNote}</span>
          {cpfNote ? <span className="rounded border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt">{cpfNote}</span> : null}
        </div>
      </td>
      <td className="py-3 text-end font-semibold text-emerald">
        <bdi dir="ltr" className="tabular-telemetry">{row.annualNetEstimate.toLocaleString()}</bdi>
      </td>
    </tr>
  );
}

function replaceSlot(set: React.Dispatch<React.SetStateAction<OfferInputs[]>>, index: number, next: OfferInputs): void {
  set((prev) => prev.map((row, i) => (i === index ? next : row)));
}

function removeSlot(set: React.Dispatch<React.SetStateAction<OfferInputs[]>>, index: number): void {
  set((prev) => prev.filter((_, i) => i !== index));
}
