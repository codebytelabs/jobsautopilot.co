import { describe, expect, it } from 'vitest';

import { redactPii, restorePii } from '../src/pii-redactor';

const SAMPLE = [
  'Email jane.doe@example.com and again jane.doe@example.com.',
  'NRIC S1234567A T7654321B F1234567C G7654321D.',
  'SSN 123-45-6789.',
  'Phone +65 9123 4567 and +1-415-555-0199.',
  'Home 123 Market Street.',
  'Aadhaar 1234 5678 9012 and 234567890123.',
].join(' ');

describe('pii redactor', () => {
  it('round-trips NRIC, email, phone, and SSN', () => {
    const redaction = redactPii(SAMPLE);
    expect(redaction.redacted).not.toContain('jane.doe@example.com');
    expect(redaction.redacted).not.toContain('S1234567A');
    expect(redaction.redacted).not.toContain('T7654321B');
    expect(redaction.redacted).not.toContain('F1234567C');
    expect(redaction.redacted).not.toContain('G7654321D');
    expect(redaction.redacted).not.toContain('123-45-6789');
    expect(redaction.redacted).not.toContain('+65 9123 4567');
    expect(redaction.redacted).not.toContain('+1-415-555-0199');
    expect(redaction.redacted).not.toContain('123 Market Street');
    expect(redaction.redacted).not.toContain('1234 5678 9012');
    expect(redaction.redacted).not.toContain('234567890123');
    expect(redaction.redacted).toContain('<PII_EMAIL_1>');
    expect(redaction.redacted).toContain('<PII_NRIC_1>');
    expect(redaction.redacted).toContain('<PII_NRIC_4>');
    expect(redaction.redacted).toContain('<PII_SSN_1>');
    expect(redaction.redacted).toContain('<PII_PHONE_1>');
    expect(redaction.redacted).toContain('<PII_PHONE_2>');
    expect(redaction.redacted).toContain('<PII_ADDRESS_1>');
    expect(redaction.redacted).toContain('<PII_AADHAAR_1>');
    expect(redaction.redacted).toContain('<PII_AADHAAR_2>');
    expect(redaction.redacted.match(/<PII_EMAIL_1>/g)).toHaveLength(2);
    expect(restorePii(redaction.redacted, redaction)).toBe(SAMPLE);
  });

  it('reuses one placeholder for the same email', () => {
    const redaction = redactPii('a@b.co and a@b.co');
    expect(redaction.replacements).toEqual([
      { placeholder: '<PII_EMAIL_1>', original: 'a@b.co', kind: 'EMAIL' },
    ]);
  });

  it('skips redaction when contact fields are allowed', () => {
    const text = 'jane.doe@example.com S1234567A';
    const redaction = redactPii(text, { allowContactFields: true });
    expect(redaction.redacted).toBe(text);
    expect(redaction.replacements).toEqual([]);
    expect(restorePii(redaction.redacted, redaction)).toBe(text);
  });
});
