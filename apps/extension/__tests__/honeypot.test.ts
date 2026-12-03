import { describe, expect, it } from 'vitest';
import { classifyField, isSensitiveLabel, type FieldSnapshot } from '../lib/honeypot-filter';

describe('honeypot and sensitive filters', () => {
  it('flags honeypot styling', () => {
    const snapshot: FieldSnapshot = { display: 'none', ariaHidden: 'true' };
    expect(classifyField(snapshot)).toBe('skip_honeypot');
  });

  it('flags 1px trap fields', () => {
    expect(classifyField({ width: 1, height: 1 })).toBe('skip_honeypot');
  });

  it('flags sensitive EEO labels', () => {
    expect(isSensitiveLabel('Gender (EEO)')).toBe(true);
    expect(classifyField({ labelText: 'Veteran status' })).toBe('skip_sensitive');
  });

  it('allows standard contact labels', () => {
    expect(classifyField({ labelText: 'Email address' })).toBe('fill');
  });
});