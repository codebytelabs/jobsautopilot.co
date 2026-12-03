import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCountryPack } from '@ja/core/country';
import { CountryLintResultSchema, CountryPackSchema, type CountryPackId } from '@ja/core/types';
import { describe, expect, it } from 'vitest';
import au from '../packs/au.json';
import deDach from '../packs/de_dach.json';
import gulfMena from '../packs/gulf_mena.json';
import india from '../packs/in.json';
import nlEu from '../packs/nl_eu.json';
import sgApac from '../packs/sg_apac.json';
import uk from '../packs/uk.json';
import us from '../packs/us.json';
import { lintResumeAgainstCountryPack, listCountryPacks } from '../src/index';

const HERE = dirname(fileURLToPath(import.meta.url));

const PACKS: ReadonlyArray<{ id: CountryPackId; json: unknown }> = [
  { id: 'us', json: us },
  { id: 'uk', json: uk },
  { id: 'de_dach', json: deDach },
  { id: 'nl_eu', json: nlEu },
  { id: 'sg_apac', json: sgApac },
  { id: 'au', json: au },
  { id: 'in', json: india },
  { id: 'gulf_mena', json: gulfMena },
];

const PROTECTED = { photo: 'face.png', dob: '1990-01-01', nationality: 'AE' };

describe('country packs', () => {
  it('safeParses all 8 packs at ruleset 2.0.0', () => {
    expect(listCountryPacks()).toHaveLength(8);
    for (const pack of PACKS) {
      const parsed = CountryPackSchema.safeParse(pack.json);
      expect(parsed.success, pack.id).toBe(true);
      if (!parsed.success) {
        continue;
      }
      expect(parsed.data.pack_id).toBe(pack.id);
      expect(parsed.data.ruleset_version).toBe('2.0.0');
      expect(parsed.data.validation_status).toBe('verified_schema_pending_local_recruiter_signoff');
      expect(loadCountryPack(pack.json).pack_id).toBe(pack.id);
    }
  });

  it('encodes the jurisdiction rules that fit the shared schema', () => {
    const parsed = Object.fromEntries(PACKS.map((pack) => [pack.id, CountryPackSchema.parse(pack.json)]));
    expect(parsed.us?.paper_size).toBe('letter');
    expect(parsed.us?.locales).toEqual(['en-US']);
    expect(parsed.us?.default_currency).toBe('USD');
    expect(parsed.us?.payments.primary_provider).toBe('stripe');
    expect(parsed.us?.payments.methods).toContain('card');
    expect(parsed.us?.forbidden_fields).toEqual(expect.arrayContaining(['photo', 'dob', 'marital_status', 'nationality']));
    expect(parsed.uk?.paper_size).toBe('a4');
    expect(parsed.uk?.locales).toEqual(['en-GB']);
    expect(parsed.uk?.default_currency).toBe('GBP');
    expect(parsed.uk?.forbidden_fields).toEqual(expect.arrayContaining(['photo', 'dob', 'marital_status']));
    expect(parsed.de_dach?.countries).toEqual(['DE', 'AT', 'CH']);
    expect(parsed.de_dach?.locales).toEqual(['de-DE', 'en-GB']);
    expect(parsed.de_dach?.lint_rules.require_cefr_for_languages).toBe(true);
    expect(parsed.de_dach?.opt_in_only_fields).toContain('photo');
    expect(parsed.de_dach?.forbidden_fields).not.toContain('photo');
    expect(parsed.de_dach?.default_currency).toBe('EUR');
    expect(parsed.nl_eu?.countries).toEqual(['NL']);
    expect(parsed.nl_eu?.locales).toEqual(['en-GB', 'nl-NL']);
    expect(parsed.nl_eu?.forbidden_fields).toEqual(expect.arrayContaining(['photo', 'dob']));
    expect(parsed.sg_apac?.salary_display_period).toBe('month');
    expect(parsed.sg_apac?.default_currency).toBe('SGD');
    expect(parsed.sg_apac?.payments.methods).toEqual(expect.arrayContaining(['card', 'paynow']));
    expect(parsed.sg_apac?.regulatory_regime.primary_laws.join(' ')).toContain('manual_copy_kit_only: true');
    expect(parsed.au?.countries).toEqual(['AU']);
    expect(parsed.au?.max_pages_junior).toBe(2);
    expect(parsed.au?.max_pages_senior).toBe(3);
    expect(parsed.au?.default_currency).toBe('AUD');
    expect(parsed.au?.forbidden_fields).toEqual(expect.arrayContaining(['photo', 'dob']));
    expect(parsed.in?.salary_display_period).toBe('lpa');
    expect(parsed.in?.default_currency).toBe('INR');
    expect(parsed.in?.payments.primary_provider).toBe('razorpay');
    expect(parsed.in?.regulatory_regime.primary_laws.join(' ')).toContain('DPDP');
    expect(parsed.gulf_mena?.countries).toEqual(['AE', 'SA']);
    expect(parsed.gulf_mena?.locales).toEqual(['en-GB', 'ar-AE']);
    expect(parsed.gulf_mena?.rtl_supported).toBe(true);
    expect(parsed.gulf_mena?.opt_in_only_fields).toEqual(expect.arrayContaining(['photo', 'nationality', 'dob']));
    expect(parsed.gulf_mena?.regulatory_regime.primary_laws.join(' ')).toContain('PDPL');
    expect(parsed.gulf_mena?.regulatory_regime.primary_laws.join(' ')).toContain('DIFC');
  });

  it('keeps Singapore copy-kit text from pairing identity login with automation', () => {
    const raw = readFileSync(resolve(HERE, '../packs/sg_apac.json'), 'utf8');
    expect(raw.includes('singpass_automation')).toBe(false);
    const mentionsIdentityLogin = /singpass/i.test(raw);
    const mentionsAutomation = /automate/i.test(raw);
    expect(mentionsIdentityLogin && mentionsAutomation).toBe(false);
  });

  it('rejects a pack that does not match CountryPackSchema', () => {
    expect(() => loadCountryPack({ pack_id: 'us' })).toThrow(/Invalid country pack|Required/);
  });
});

describe('lintResumeAgainstCountryPack', () => {
  it('hard-fails US, UK, and AU resumes that contain photo or dob', () => {
    for (const packId of ['us', 'uk', 'au'] as const) {
      const result = lintResumeAgainstCountryPack({ photo: 'face.png', dob: '1990-01-01' }, packId);
      expect(CountryLintResultSchema.safeParse(result).success).toBe(true);
      expect(result.passed).toBe(false);
      expect(result.errors.map((issue) => issue.field).sort()).toEqual(['dob', 'photo']);
      expect(result.auto_stripped_fields.slice().sort()).toEqual(['dob', 'photo']);
      expect(result.errors.every((issue) => issue.code === 'FORBIDDEN_FIELD')).toBe(true);
    }
  });

  it('flags a de_dach resume that is missing CEFR levels', () => {
    const missing = lintResumeAgainstCountryPack({ languages: [{ name: 'German' }] }, 'de_dach');
    expect(missing.passed).toBe(false);
    expect(missing.errors.some((issue) => issue.code === 'CEFR_REQUIRED')).toBe(true);
    const present = lintResumeAgainstCountryPack(
      { languages: [{ name: 'German', cefr: 'C1' }] },
      'de_dach',
    );
    expect(present.errors.some((issue) => issue.code === 'CEFR_REQUIRED')).toBe(false);
    expect(present.passed).toBe(true);
  });

  it('keeps de_dach photo off unless that field opts in', () => {
    const blocked = lintResumeAgainstCountryPack(
      { photo: 'portrait.png', languages: [{ name: 'German', cefr: 'B2' }] },
      'de_dach',
    );
    expect(blocked.errors.some((issue) => issue.field === 'photo' && issue.code === 'OPT_IN_REQUIRED')).toBe(true);
    const allowed = lintResumeAgainstCountryPack(
      {
        photo: 'portrait.png',
        languages: [{ name: 'German', cefr: 'B2' }],
        opt_in: { photo: true },
      },
      'de_dach',
    );
    expect(allowed.errors.some((issue) => issue.field === 'photo')).toBe(false);
  });

  it('rejects gulf_mena protected fields unless opt_in is true for that field', () => {
    const rejected = lintResumeAgainstCountryPack(PROTECTED, 'gulf_mena');
    expect(rejected.passed).toBe(false);
    expect(rejected.errors.map((issue) => issue.field).sort()).toEqual(['dob', 'nationality', 'photo']);
    expect(rejected.errors.every((issue) => issue.code === 'OPT_IN_REQUIRED')).toBe(true);
    const accepted = lintResumeAgainstCountryPack(
      { ...PROTECTED, opt_in: { photo: true, nationality: true, dob: true } },
      'gulf_mena',
    );
    expect(accepted.passed).toBe(true);
    expect(accepted.auto_stripped_fields).toEqual([]);
  });

  it('allows an Australia senior resume of 3 pages and rejects 4', () => {
    expect(lintResumeAgainstCountryPack({ page_count: 3, seniority: 'senior' }, 'au').passed).toBe(true);
    expect(lintResumeAgainstCountryPack({ page_count: 4, seniority: 'senior' }, 'au').passed).toBe(false);
    expect(lintResumeAgainstCountryPack({ page_count: 2 }, 'au').passed).toBe(true);
  });
});

describe('core country loader boundary', () => {
  it('does not import country packs, the database package, or node:fs', () => {
    const dir = resolve(HERE, '../../core/src/country');
    const files = readdirSync(dir).filter((name) => name.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      const source = readFileSync(resolve(dir, name), 'utf8');
      expect(source.includes('@ja/country-packs'), name).toBe(false);
      expect(source.includes('node:fs'), name).toBe(false);
      expect(source.includes('@ja/db'), name).toBe(false);
    }
  });
});
