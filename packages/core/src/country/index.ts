import type { CountryPackId } from '../types/common';

export const SUPPORTED_COUNTRY_PACK_IDS: readonly CountryPackId[] = [
  'us',
  'uk',
  'de_dach',
  'nl_eu',
  'sg_apac',
  'au',
  'in',
  'gulf_mena',
] as const;

export { CountryPackValidationError, loadCountryPack } from './loader';
export * from './global-atlas';
export * from './archetype-resolver';
