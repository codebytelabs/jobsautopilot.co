import type { ApplyTier } from '@ja/core/types';

export const EXTENSION_HUMAN_SUBMIT_GATE = true as const;
export const SUPPORTED_EXTENSION_TIERS: readonly ApplyTier[] = ['T1', 'T2'] as const;

export { copyKit, humanMustSubmit } from './apply-gate';
