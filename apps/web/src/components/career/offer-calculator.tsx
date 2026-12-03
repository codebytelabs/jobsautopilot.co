'use client';

import { useMemo, useState, type ReactElement } from 'react';
import {
  CURRENCIES,
  compareOffers,
  type OfferCurrency,
  type OfferInputs,
} from './offer-math';

const EMPTY: OfferInputs = {
  currency: 'USD',
  base: 120_000,
  bonus: 10_000,
  signOn: 15_000,
  rsu4yr: 80_000,
};

export function OfferCalculator(): ReactElement {
  const [slots, setSlots] = useState<OfferInputs[]>([EMPTY, { ...EMPTY, currency: 'SGD' }]);
  const rows = useMemo(() => compareOffers(slots), [slots]);

  return (
    <section>
      <h2>Offer comparison (ESTIMATE nets)</h2>
      <p>Up to three offers. RSU vests evenly over four years.</p>
      {slots.map((slot, index) => (
        <OfferRow
          key={`offer-${index}`}
          slot={slot}
          onChange={(next) => replaceSlot(setSlots, index, next)}
        />
      ))}
      {slots.length < 3 ? (
        <button type="button" onClick={() => setSlots((s) => [...s, { ...EMPTY, currency: 'EUR' }])}>
          Add offer
        </button>
      ) : null}
      <table>
        <thead>
          <tr>
            <th>Currency</th>
            <th>Gross (ESTIMATE)</th>
            <th>Net (ESTIMATE)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.currency}>
              <td>{row.currency}</td>
              <td>{row.annualGrossEstimate.toLocaleString()}</td>
              <td>{row.annualNetEstimate.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

type RowProps = {
  slot: OfferInputs;
  onChange: (next: OfferInputs) => void;
};

function OfferRow({ slot, onChange }: RowProps): ReactElement {
  return (
    <fieldset>
      <label>
        Currency
        <select
          value={slot.currency}
          onChange={(e) => onChange({ ...slot, currency: e.target.value as OfferCurrency })}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <NumberField label="Base" value={slot.base} onChange={(base) => onChange({ ...slot, base })} />
      <NumberField
        label="Bonus"
        value={slot.bonus}
        onChange={(bonus) => onChange({ ...slot, bonus })}
      />
      <NumberField
        label="Sign-on"
        value={slot.signOn}
        onChange={(signOn) => onChange({ ...slot, signOn })}
      />
      <NumberField
        label="4-yr RSU total"
        value={slot.rsu4yr}
        onChange={(rsu4yr) => onChange({ ...slot, rsu4yr })}
      />
    </fieldset>
  );
}

type NumProps = { label: string; value: number; onChange: (n: number) => void };

function NumberField({ label, value, onChange }: NumProps): ReactElement {
  return (
    <label>
      {label}
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        min={0}
        step={1000}
      />
    </label>
  );
}

function replaceSlot(
  set: React.Dispatch<React.SetStateAction<OfferInputs[]>>,
  index: number,
  next: OfferInputs,
): void {
  set((prev) => prev.map((row, i) => (i === index ? next : row)));
}