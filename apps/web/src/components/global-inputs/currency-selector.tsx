'use client';

import { SUPPORTED_CURRENCIES, type SupportedCurrency } from '@ja/core/country';
import { useId, useMemo, type ReactElement } from 'react';

export interface CurrencySelectorProps {
  value: string;
  onChange: (code: string) => void;
  id?: string;
  label?: string;
}

const CURRENCY_GROUPS: ReadonlyArray<{ label: string; codes: readonly string[] }> = [
  { label: 'Global Major', codes: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF'] },
  { label: 'Europe', codes: ['SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'RON'] },
  { label: 'Middle East & Africa', codes: ['AED', 'SAR', 'QAR', 'ILS', 'ZAR', 'NGN', 'KES', 'EGP'] },
  { label: 'Asia-Pacific', codes: ['SGD', 'INR', 'JPY', 'KRW', 'HKD', 'TWD', 'CNY', 'NZD', 'PHP', 'IDR', 'MYR', 'THB', 'VND'] },
  { label: 'Latin America', codes: ['BRL', 'MXN', 'ARS', 'COP', 'CLP'] },
];

interface GroupedCurrencies {
  label: string;
  items: SupportedCurrency[];
}

function buildCurrencyGroups(): GroupedCurrencies[] {
  const byCode = new Map(SUPPORTED_CURRENCIES.map((c) => [c.code, c]));
  const assigned = new Set<string>();
  const groups: GroupedCurrencies[] = CURRENCY_GROUPS.map((group) => {
    const items = group.codes
      .map((code) => byCode.get(code))
      .filter((item): item is SupportedCurrency => Boolean(item));
    for (const item of items) assigned.add(item.code);
    return { label: group.label, items };
  }).filter((group) => group.items.length > 0);

  const remaining = SUPPORTED_CURRENCIES.filter((c) => !assigned.has(c.code));
  if (remaining.length > 0) {
    groups.push({ label: 'Other Currencies', items: remaining });
  }
  return groups;
}

export function CurrencySelector({
  value,
  onChange,
  id,
  label = 'Compensation Currency',
}: CurrencySelectorProps): ReactElement {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const groups = useMemo(() => buildCurrencyGroups(), []);

  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-xs font-medium text-ink-secondary">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-telemetry h-9 w-full rounded-md border border-border bg-canvas px-3 text-start text-xs text-ink focus:border-cobalt focus:outline-none"
      >
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.items.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code} ({currency.symbol}) — {currency.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
