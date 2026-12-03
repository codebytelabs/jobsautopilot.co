import { loadCountryPack } from '@ja/core/country';
import type { CountryPack, CountryPackId } from '@ja/core/types';
import au from '../packs/au.json';
import deDach from '../packs/de_dach.json';
import gulfMena from '../packs/gulf_mena.json';
import india from '../packs/in.json';
import nlEu from '../packs/nl_eu.json';
import sgApac from '../packs/sg_apac.json';
import uk from '../packs/uk.json';
import us from '../packs/us.json';

const PARSED: Record<CountryPackId, CountryPack> = {
  us: loadCountryPack(us),
  uk: loadCountryPack(uk),
  de_dach: loadCountryPack(deDach),
  nl_eu: loadCountryPack(nlEu),
  sg_apac: loadCountryPack(sgApac),
  au: loadCountryPack(au),
  in: loadCountryPack(india),
  gulf_mena: loadCountryPack(gulfMena),
};

export function getCountryPack(packId: CountryPackId): CountryPack {
  const pack = PARSED[packId];
  if (!pack) {
    throw new Error(`Unknown country pack: ${packId}`);
  }
  return pack;
}

export function listCountryPacks(): readonly CountryPack[] {
  return Object.values(PARSED);
}
