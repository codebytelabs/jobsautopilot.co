import { ashbyAdapter } from './ashby';
import { greenhouseAdapter } from './greenhouse';
import { leverAdapter } from './lever';
import { personioAdapter } from './personio';
import { recruiteeAdapter } from './recruitee';
import { smartAriaT2Adapter } from './smart-aria-t2';
import { smartrecruitersAdapter } from './smartrecruiters';
import type { AtsAdapter } from './types';
import { workdayAdapter } from './workday';

const T1_ADAPTERS: readonly AtsAdapter[] = [
  greenhouseAdapter,
  leverAdapter,
  ashbyAdapter,
  workdayAdapter,
  smartrecruitersAdapter,
  recruiteeAdapter,
  personioAdapter,
];

export function listAdapters(): readonly AtsAdapter[] {
  return [...T1_ADAPTERS, smartAriaT2Adapter];
}

export function resolveAdapter(url: string): AtsAdapter {
  const hit = T1_ADAPTERS.find((adapter) => adapter.matchUrl(url));
  return hit ?? smartAriaT2Adapter;
}