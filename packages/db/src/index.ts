import type { TruthNodeStatus } from '@ja/core/types';

export const DB_SCHEMA_VERSION = '2.0.0' as const;
export const VERIFIED_TRUTH_STATUSES: readonly TruthNodeStatus[] = ['confirmed', 'edited'] as const;

export * from './client';
export * from './inbound-lookup';
export * as schema from './schema/index';
export * from './schema/index';
