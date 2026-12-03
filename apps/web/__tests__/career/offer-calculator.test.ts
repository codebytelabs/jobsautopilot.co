import { describe, expect, it } from 'vitest';
import golden from './offer-fixture.golden.json';
import {
  annualGross,
  compareOffers,
  yearlyNetEstimate,
  type OfferInputs,
} from '../../src/components/career/offer-math';

// Numbers must match services/engine/app/career/tax_constants.py and offer_calculator.py

describe('offer-math', () => {
  it('matches golden USD fixture', () => {
    const input = golden.fixture as OfferInputs;
    const row = yearlyNetEstimate(input);
    expect(row.annualGrossEstimate).toBe(golden.usdNet.annualGrossEstimate);
    expect(row.annualNetEstimate).toBe(golden.usdNet.annualNetEstimate);
  });

  it('orders SAR vs SGD vs EUR vs AED nets', () => {
    const sample = golden.directionSample;
    const eur = yearlyNetEstimate({ ...sample, currency: 'EUR' });
    const aed = yearlyNetEstimate({ ...sample, currency: 'AED' });
    const sar = yearlyNetEstimate({ ...sample, currency: 'SAR' });
    const sgd = yearlyNetEstimate({ ...sample, currency: 'SGD' });
    expect(aed.annualNetEstimate).toBeGreaterThan(eur.annualNetEstimate);
    expect(sar.annualNetEstimate).toBeGreaterThan(eur.annualNetEstimate);
    expect(sgd.annualNetEstimate).toBeLessThan(aed.annualNetEstimate);
  });

  it('adds rsu_4yr/4 to annual gross', () => {
    const baseOnly = annualGross(100000, 0, 0, 0);
    const withRsu = annualGross(100000, 0, 0, 80000);
    expect(withRsu - baseOnly).toBe(golden.rsuDelta);
  });

  it('compares up to three offers', () => {
    const rows = compareOffers([
      golden.fixture as OfferInputs,
      { ...(golden.fixture as OfferInputs), currency: 'SAR' },
    ]);
    expect(rows).toHaveLength(2);
  });
});