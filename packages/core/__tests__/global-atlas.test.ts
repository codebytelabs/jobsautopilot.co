import { describe, expect, it } from 'vitest';
import {
  ALL_ISO_COUNTRY_CODES,
  CV_ARCHETYPES,
  GLOBAL_MACRO_REGIONS,
  SUPPORTED_CURRENCIES,
  formatSalaryFloor,
  resolveCvArchetype,
  resolveIsoCountryName,
  searchGlobalLocations,
} from '../src/country/index';
import {
  AnswerVaultSchema,
  CoverNoteDraftSchema,
  CvArchetypeIdSchema,
  CvVisualThemeSchema,
  DEFAULT_ANSWER_VAULT,
  OpenEndedIntentSchema,
} from '../src/types/index';

describe('Global 249-Country Atlas & Currencies', () => {
  it('exposes exactly 249 unique ISO-3166-1 alpha-2 country codes, 10 macro-regions, and 32+ currencies', () => {
    expect(ALL_ISO_COUNTRY_CODES).toHaveLength(249);
    expect(new Set(ALL_ISO_COUNTRY_CODES).size).toBe(249);
    expect(GLOBAL_MACRO_REGIONS).toHaveLength(10);
    expect(SUPPORTED_CURRENCIES.length).toBeGreaterThanOrEqual(32);

    for (const currency of SUPPORTED_CURRENCIES) {
      expect(currency.code).toMatch(/^[A-Z]{3}$/);
      expect(currency.symbol.length).toBeGreaterThan(0);
      expect(currency.label.length).toBeGreaterThan(0);
    }
  });

  it('resolves ISO codes and aliases cleanly via Intl.DisplayNames', () => {
    expect(resolveIsoCountryName('BR')).toBe('Brazil');
    expect(resolveIsoCountryName('JP')).toBe('Japan');
    expect(resolveIsoCountryName('NG')).toBe('Nigeria');
    expect(resolveIsoCountryName('PL')).toBe('Poland');
    expect(resolveIsoCountryName('CA')).toBe('Canada');
    expect(resolveIsoCountryName('UK')).toBe('United Kingdom');
    expect(resolveIsoCountryName('UAE')).toBe('United Arab Emirates');
  });

  it('formats salary floors with currency-aware symbols', () => {
    expect(formatSalaryFloor(150000, 'USD')).toBe('$150k+');
    expect(formatSalaryFloor(150000, 'EUR')).toBe('€150k+');
    expect(formatSalaryFloor(120000, 'GBP')).toBe('£120k+');
    expect(formatSalaryFloor(180000, 'CHF')).toBe('CHF 180k+');
    expect(formatSalaryFloor(240000, 'AED')).toBe('AED 240k+');
  });

  it.each([
    ['Brazil', 'BR'],
    ['BR', 'BR'],
    ['São Paulo', 'BR'],
    ['Japan', 'JP'],
    ['Nigeria', 'NG'],
    ['Poland', 'PL'],
    ['Canada', 'CA'],
    ['Worldwide', 'WORLDWIDE_REMOTE'],
  ])('searchGlobalLocations(%s) matches %s', (query, expectedCode) => {
    const results = searchGlobalLocations(query);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((item) => item.code === expectedCode || item.countryCode === expectedCode)).toBe(true);
  });
});

describe('Universal CV Archetype Resolver', () => {
  it.each([
    ['BR', 'americas_letter', 'letter'],
    ['CA', 'americas_letter', 'letter'],
    ['MX', 'americas_letter', 'letter'],
    ['JP', 'apac_metrics_a4', 'A4'],
    ['NG', 'uk_commonwealth_a4', 'A4'],
    ['PL', 'eu_dach_a4', 'A4'],
    ['SE', 'eu_nordic_benelux_a4', 'A4'],
    ['SA', 'mena_gcc_a4', 'A4'],
    ['NZ', 'oceania_a4', 'A4'],
    ['Worldwide', 'global_universal_a4', 'A4'],
    ['São Paulo, Brazil', 'americas_letter', 'letter'],
    ['Berlin (Remote)', 'eu_dach_a4', 'A4'],
  ] as const)('resolveCvArchetype(%s) -> %s (%s)', (location, expectedId, expectedPaper) => {
    const policy = resolveCvArchetype(location);
    expect(policy.id).toBe(expectedId);
    expect(policy.paperSize).toBe(expectedPaper);
    expect(CV_ARCHETYPES[expectedId]).toEqual(policy);
  });

  it('honors explicit preferred archetype override and ignores auto override', () => {
    expect(resolveCvArchetype('BR', 'eu_dach_a4').id).toBe('eu_dach_a4');
    expect(resolveCvArchetype('Worldwide', 'americas_letter').id).toBe('americas_letter');
    expect(resolveCvArchetype('JP', 'auto').id).toBe('apac_metrics_a4');
  });
});

describe('Studio v3 Schemas', () => {
  it('validates archetype IDs, visual themes, open-ended intent, answer vault, and cover note draft', () => {
    expect(CvArchetypeIdSchema.parse('americas_letter')).toBe('americas_letter');
    expect(CvVisualThemeSchema.parse('classic_engineering')).toBe('classic_engineering');
    expect(AnswerVaultSchema.parse(DEFAULT_ANSWER_VAULT)).toEqual(DEFAULT_ANSWER_VAULT);
    expect(
      OpenEndedIntentSchema.parse({
        rawPrompt: 'Remote Go/Rust backend roles in Europe or Canada',
        parsedRoles: ['Backend Engineer'],
        parsedLocations: ['EUROPE_EEA', 'CA'],
        parsedSkills: ['Go', 'Rust'],
        excludedTerms: ['ad-tech'],
        visaRequired: true,
        remotePreference: 'remote',
      }).remotePreference,
    ).toBe('remote');
    expect(
      CoverNoteDraftSchema.parse({
        subjectLine: 'Staff Backend Engineer — Go & Distributed Systems',
        coverLetterBody: 'Three concise paragraphs.',
        recruiterColdNote: 'Short direct note.',
        groundedFactsUsed: ['Reduced p99 latency by 34%'],
      }).subjectLine,
    ).toContain('Staff Backend');
  });
});
