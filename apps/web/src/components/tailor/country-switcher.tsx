'use client';

import type { ReactElement } from 'react';

export const TAILOR_COUNTRY_PACKS = [
  'us',
  'uk',
  'de_dach',
  'nl_eu',
  'sg_apac',
  'au',
  'in',
  'gulf_mena',
] as const;

export type TailorCountryPack = (typeof TAILOR_COUNTRY_PACKS)[number];

export interface CountrySwitcherProps {
  value: TailorCountryPack;
  onChange: (pack: TailorCountryPack) => void;
  previewLine?: string | undefined;
}

export function CountrySwitcher({
  value,
  onChange,
  previewLine = 'Senior software engineer — tailored preview',
}: CountrySwitcherProps): ReactElement {
  const previewDir = value === 'gulf_mena' ? 'rtl' : 'ltr';
  return (
    <div className="space-y-3">
      <label htmlFor="tailor-country-pack" className="block text-sm font-medium text-ink">
        Country format
      </label>
      <select
        id="tailor-country-pack"
        value={value}
        onChange={(event) => onChange(event.target.value as TailorCountryPack)}
        className="min-h-11 w-full max-w-xs rounded-md border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        {TAILOR_COUNTRY_PACKS.map((pack) => (
          <option key={pack} value={pack}>
            {pack}
          </option>
        ))}
      </select>
      <p
        data-testid="country-preview"
        dir={previewDir}
        className="rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink-secondary"
      >
        {previewLine}
      </p>
    </div>
  );
}