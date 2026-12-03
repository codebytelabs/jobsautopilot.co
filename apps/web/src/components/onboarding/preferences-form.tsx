'use client';

import type { ReactElement } from 'react';

const PACKS = ['us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena'] as const;

export function PreferencesForm(): ReactElement {
  return (
    <form aria-label="Preferences">
      <label htmlFor="target-pack">
        Target country pack
        <select id="target-pack" defaultValue="sg_apac">
          {PACKS.map((pack) => (
            <option key={pack} value={pack}>
              {pack}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
