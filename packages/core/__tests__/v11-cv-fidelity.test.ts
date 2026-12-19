import { describe, expect, it } from 'vitest';
import { parseCvTier1 } from '../src/cv-extract/tier1-parser';
import type { Tier0Extraction } from '../src/cv-extract/types';
import { buildCanonicalCvDocument, dedupeContactParts } from '../src/tailoring/cv-document';
import type { BaseCvProfile } from '../src/types/autopilot';
import { upgradeBaseCvToV2 } from '../src/types/cv-canonical';

function makeBaseCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Jordan Vance',
    headline: 'Principal Infrastructure Engineer',
    location: 'Singapore',
    email: 'jordan.vance@example.com',
    phone: '+65-9000-1122',
    linkedinUrl: 'https://linkedin.com/in/jordan-vance',
    summary: 'Infrastructure engineer specializing in high-availability database platforms.',
    skills: ['PostgreSQL', 'Terraform'],
    education: 'B.Eng. Computer Science, National Technical University',
    languages: ['English (Native)'],
    experiences: [{
      id: 'exp-1',
      roleTitle: 'Lead DBA',
      company: 'Apex Clearing',
      period: '2021 – Present',
      location: 'Singapore',
      bullets: ['Operated multi-region PostgreSQL clusters with 99.99% availability.'],
    }],
    sourceFileName: 'Jordan_Vance_CV.pdf',
    updatedAt: '2026-12-19T00:00:00Z',
    ...overrides,
  };
}

describe('V11-01 CV Engine Fidelity', () => {
  it('clamps mappedWordCount <= rawWordCount and keeps coverageRatio <= 1', () => {
    const plainText = [
      'Jordan Vance',
      'jordan.vance@example.com | +65-9000-1122 | https://github.com/jordan-vance',
      'Experience',
      'Lead DBA | Apex Clearing | 2021-01 - 2025-12',
      '• Built multi-region PostgreSQL-15/16 HA clusters',
    ].join('\n');
    const tier0: Tier0Extraction = {
      sourceFormat: 'text',
      plainText,
      blocks: plainText.split('\n').map((text) => ({ kind: 'paragraph', text })),
      links: [{ text: 'GitHub', url: 'https://github.com/jordan-vance', kind: 'github' }],
      rawWordCount: 15,
    };

    const parsed = parseCvTier1(tier0, 'jordan_vance.txt');
    expect(parsed.extractionAudit.mappedWordCount).toBeLessThanOrEqual(parsed.extractionAudit.rawWordCount);
    expect(parsed.extractionAudit.coverageRatio).toBeLessThanOrEqual(1);
    expect(parsed.extractionAudit.coverageRatio).toBeGreaterThan(0);
  });

  it('deduplicates contact tokens and strips embedded email/phone from location and links', () => {
    const baseCv = makeBaseCv({
      location: 'Singapore | +65-9000-1122 | JORDAN.VANCE@EXAMPLE.COM | Singapore',
      linkedinUrl: 'https://linkedin.com/in/jordan-vance | jordan.vance@example.com',
      portfolioUrl: 'https://linkedin.com/in/jordan-vance/',
    });
    const doc = buildCanonicalCvDocument({ baseCv });

    expect(doc.contact.location).toBe('Singapore');
    expect(doc.contact.phone).toBe('+65-9000-1122');
    expect(doc.contact.email).toBe('jordan.vance@example.com');
    expect(doc.contact.linkedinUrl).toBe('https://linkedin.com/in/jordan-vance');
    expect(doc.contact.portfolioUrl).toBeUndefined();
    expect(dedupeContactParts(['Singapore | +65-9000-1122', '+65-9000-1122', 'A@B.COM', 'a@b.com'])).toEqual([
      'Singapore', '+65-9000-1122', 'A@B.COM',
    ]);
  });

  it('strips duplicate trailing dates from education institution and degree when startDate/endDate exist', () => {
    const base = makeBaseCv();
    const v2 = upgradeBaseCvToV2(base);
    const baseCv = makeBaseCv({
      v2: {
        ...v2,
        education: [
          {
            id: 'edu-1',
            institution: 'National Technical University | 2005 - 2009',
            degree: 'B.Eng. Computer Science (2005 – 2009)',
            fieldOfStudy: '',
            location: 'Singapore',
            startDate: '2005',
            endDate: '2009',
            highlights: [],
          },
        ],
      },
    });
    const doc = buildCanonicalCvDocument({ baseCv });
    expect(doc.educationEntries?.[0]?.institution).toBe('National Technical University');
    expect(doc.educationEntries?.[0]?.degree).toBe('B.Eng. Computer Science');
    expect(doc.educationEntries?.[0]?.period).toBe('2005 – 2009');
  });
});
