import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  cvProfileDtoToCanonicalV2,
  parseCvTier1,
  unpackDocxBytes,
  verifyExtractedCvProvenance,
} from '../src/cv-extract';
import { createEmptyCvProfileV2, type CvProfileV2 } from '../src/types/cv-canonical';
import { buildSyntheticDbaDocxBytes } from './helpers/synthetic-dba-docx';

const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);

const SAMPLE_RAW_CV = `
Jane Doe
Senior Database Administrator
Singapore
Email: jane.dba@example.com
Phone: +65 8123 4567
LinkedIn: https://linkedin.com/in/janedba

EXPERIENCE
Senior Database Administrator | Apex Bank | 2021 - Present | Singapore
- Managed 200 PostgreSQL and Oracle production clusters with 40% faster failover recovery.
- Automated backup verification using PowerShell and NetBackup.

SKILLS
Databases: PostgreSQL, Oracle, MSSQL
Tools: PowerShell, NetBackup

CERTIFICATIONS
Oracle Certified Professional (2022)
`;

function buildBaselineFromSample(): CvProfileV2 {
  const base = createEmptyCvProfileV2('jane_dba.txt');
  return {
    ...base,
    identity: {
      fullName: 'Jane Doe',
      headline: 'Senior Database Administrator',
      location: { city: 'Singapore', region: '', country: '', raw: 'Singapore' },
      workAuthorization: '',
    },
    contact: {
      email: 'jane.dba@example.com',
      phone: '+65 8123 4567',
      links: [{ id: 'l1', label: 'LinkedIn', kind: 'linkedin', url: 'https://linkedin.com/in/janedba' }],
    },
    skillCategories: [
      { id: 'sc1', category: 'Databases', items: ['PostgreSQL', 'Oracle', 'MSSQL'] },
      { id: 'sc2', category: 'Tools', items: ['PowerShell', 'NetBackup'] },
    ],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Senior Database Administrator',
        company: 'Apex Bank',
        startDate: '2021',
        endDate: 'Present',
        isCurrent: true,
        periodRaw: '2021 - Present',
        location: 'Singapore',
        employmentType: '',
        companySummary: '',
        highlights: [
          { id: 'h1', text: 'Managed 200 PostgreSQL and Oracle production clusters with 40% faster failover recovery.' },
          { id: 'h2', text: 'Automated backup verification using PowerShell and NetBackup.' },
        ],
      },
    ],
    certifications: [{ id: 'c1', name: 'Oracle Certified Professional', date: '2022' }],
  };
}

describe('verifyExtractedCvProvenance', () => {
  it('preserves synthetic 2-column DBA CV losslessly with zero false-positive removals', async () => {
    const bytes = buildSyntheticDbaDocxBytes();
    const tier0 = await unpackDocxBytes(bytes, inflateNode);
    const tier1Dto = parseCvTier1(tier0, 'arjun_mehta_dba_synthetic.docx');
    const canonical = cvProfileDtoToCanonicalV2(tier1Dto, 'tier1');
    const verified = verifyExtractedCvProvenance(tier0.plainText, canonical);

    expect(verified.experiences).toHaveLength(6);
    const totalBullets = verified.experiences.reduce((sum, e) => sum + e.highlights.length, 0);
    expect(totalBullets).toBe(44);
    expect(verified.contact.email).toBe('arjun.mehta@example.com');
    expect(verified.contact.phone).toContain('+65-90001122');
    expect(verified.certifications).toHaveLength(4);
    expect(verified.extractionAudit.warnings).toEqual([]);
  });

  it('surgically strips or reverts hallucinated contact info, companies, dates, metrics, skills, and SWE phrases', () => {
    const baseline = buildBaselineFromSample();
    const hallucinated: CvProfileV2 = {
      ...baseline,
      identity: {
        ...baseline.identity,
        headline: 'AI Platform Engineer — LLM Evals Specialist',
      },
      contact: {
        email: 'fabricated.ai@openai.com',
        phone: '+1 555 019 9999',
        links: [
          { id: 'l1', label: 'LinkedIn', kind: 'linkedin', url: 'https://linkedin.com/in/janedba' },
          { id: 'l2', label: 'GitHub', kind: 'github', url: 'https://github.com/hallucinated-handle' },
        ],
      },
      summary: 'Built LLM Evals pipelines across Kubernetes clusters.',
      skillCategories: [
        { id: 'sc1', category: 'Databases', items: ['PostgreSQL', 'Oracle', 'Kubernetes', 'LLM Evals'] },
      ],
      experiences: [
        {
          ...baseline.experiences[0]!,
          startDate: '2099',
          highlights: [
            { id: 'h1', text: 'Managed 200 PostgreSQL and Oracle production clusters with 40% faster failover recovery.' },
            { id: 'h_fake_metric', text: 'Reduced database latency by 99.99% and saved $12M annually.' },
            { id: 'h_fake_swe', text: 'Built LLM Evals harness for production agents.' },
          ],
        },
        {
          id: 'exp-hallucinated',
          roleTitle: 'Staff AI Architect',
          company: 'Anthropic',
          startDate: '2024',
          endDate: '2025',
          isCurrent: false,
          periodRaw: '2024 - 2025',
          location: 'Remote',
          employmentType: '',
          companySummary: '',
          highlights: [{ id: 'hf1', text: 'Architected LLM Evals platform.' }],
        },
      ],
      certifications: [
        { id: 'c1', name: 'Oracle Certified Professional', date: '2022' },
        { id: 'c2', name: 'Certified Kubernetes Prompt Architect', date: '2025' },
      ],
    };

    const verified = verifyExtractedCvProvenance(SAMPLE_RAW_CV, hallucinated, baseline);

    expect(verified.identity.headline).toBe('Senior Database Administrator');
    expect(verified.summary).toBe('');
    expect(verified.contact.email).toBe('jane.dba@example.com');
    expect(verified.contact.phone).toBe('+65 8123 4567');
    expect(verified.contact.links).toHaveLength(1);
    expect(verified.contact.links[0]?.url).toBe('https://linkedin.com/in/janedba');

    expect(verified.skillCategories[0]?.items).toEqual(['PostgreSQL', 'Oracle']);
    expect(verified.experiences).toHaveLength(1);
    expect(verified.experiences[0]?.startDate).toBe('2021');
    expect(verified.experiences[0]?.highlights.map((h) => h.text)).toEqual([
      'Managed 200 PostgreSQL and Oracle production clusters with 40% faster failover recovery.',
    ]);
    expect(verified.certifications.map((c) => c.name)).toEqual(['Oracle Certified Professional']);
    expect(verified.extractionAudit.warnings.length).toBeGreaterThanOrEqual(6);
  });

  it('allows LLM Evals only when literal llm eval or model eval exists in rawText', () => {
    const rawWithEval = `${SAMPLE_RAW_CV}\n- Built model eval suites for SQL query generation.`;
    const base = buildBaselineFromSample();
    const withEval: CvProfileV2 = {
      ...base,
      skillCategories: [{ id: 'sc1', category: 'Evaluation', items: ['LLM Evals'] }],
    };

    const verified = verifyExtractedCvProvenance(rawWithEval, withEval);
    expect(verified.skillCategories[0]?.items).toEqual(['LLM Evals']);
  });
});
