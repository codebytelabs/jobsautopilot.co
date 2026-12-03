import { CountryPackIdSchema, type CountryPackId } from '@ja/core/types';

export const COUNTRY_PACK_RULESET_VERSION = '2.0.0' as const;

export function isSupportedCountryPack(value: string): value is CountryPackId {
  return CountryPackIdSchema.safeParse(value).success;
}
