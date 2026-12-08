import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { parseCvTier1, parseDateRange, unpackDocxBytes, unpackWordXmlMap } from '../src/cv-extract';
import { expandAdjacentJobProfiles } from '../src/tailoring/role-expander';
import type { BaseCvProfile } from '../src/types/autopilot';
import { buildSyntheticDbaDocxBytes } from './helpers/synthetic-dba-docx';

const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);

describe('Lossless Tier 0 & Tier 1 CV Extractor — Synthetic 2-Column DBA DOCX Gate', () => {
  it('unpacks and parses synthetic 2-column DBA DOCX losslessly with zero hallucinations', async () => {
    const bytes = buildSyntheticDbaDocxBytes();
    const tier0 = await unpackDocxBytes(bytes, inflateNode);

    expect(tier0.sourceFormat).toBe('docx');
    expect(tier0.links.some((l) => l.url === 'mailto:arjun.mehta@example.com')).toBe(true);
    expect(tier0.links.some((l) => l.url === 'https://linkedin.com/in/arjun-mehta-dba')).toBe(true);

    const parsed = parseCvTier1(tier0, 'arjun_mehta_dba_synthetic.docx');

    expect(parsed.identity.fullName).toBe('Arjun Mehta');
    expect(parsed.identity.headline).toContain('Senior Infrastructure Engineer');
    expect(parsed.identity.workAuthorization).toMatch(/Employment Pass/i);

    expect(parsed.contact.email).toBe('arjun.mehta@example.com');
    expect(parsed.contact.phone).toContain('+65-90001122');
    expect(parsed.contact.location).toBe('Singapore');

    expect(parsed.experiences.length).toBe(6);
    expect(parsed.experiences[0]?.company).toContain('Helios Financial');
    expect(parsed.experiences[1]?.company).toContain('Northstar Systems');
    expect(parsed.experiences[2]?.company).toContain('Meridian Data');
    expect(parsed.experiences[3]?.company).toContain('Vertex Labs');
    expect(parsed.experiences[4]?.company).toContain('Summit Cloud');
    expect(parsed.experiences[5]?.company).toContain('Orion Infra');

    const totalBullets = parsed.experiences.reduce((acc, exp) => acc + exp.bullets.length, 0);
    expect(totalBullets).toBe(44);

    expect(parsed.education.length).toBe(1);
    expect(parsed.education[0]?.degree).toContain('Bachelor of Engineering');
    expect(parsed.education[0]?.institution).toContain('National Institute of Technology');

    expect(parsed.certifications.length).toBe(4);
    expect(parsed.languages.length).toBe(5);

    expect(parsed.skillCategories.length).toBeGreaterThanOrEqual(4);
    const lowerSkills = parsed.skills.map((s) => s.toLowerCase());
    expect(lowerSkills).toEqual(
      expect.arrayContaining(['mssql', 'oracle', 'sybase ase', 'postgresql', 'powershell', 'netbackup']),
    );

    const serialized = JSON.stringify(parsed);
    expect(serialized).not.toContain('LLM Evals');
    expect(serialized).not.toContain('Parsed CV History');
    expect(serialized).not.toContain('Software & Platform Engineer');

    expect(parsed.extractionAudit.coverageRatio).toBeGreaterThanOrEqual(0.88);
  });

  it('expands DBA / Cloud Infrastructure role loops for synthetic DBA profile instead of AI Platform Engineer', async () => {
    const bytes = buildSyntheticDbaDocxBytes();
    const tier0 = await unpackDocxBytes(bytes, inflateNode);
    const v2 = parseCvTier1(tier0, 'arjun_mehta_dba_synthetic.docx');

    const baseCv: BaseCvProfile = {
      fullName: v2.identity.fullName,
      headline: v2.identity.headline,
      location: v2.identity.location,
      email: v2.contact.email,
      phone: v2.contact.phone,
      summary: v2.summary,
      skills: v2.skills,
      education: v2.education.map((e) => `${e.degree} — ${e.institution}`).join('; '),
      languages: v2.languages.map((l) => l.raw),
      experiences: v2.experiences.map((e) => ({
        id: e.id,
        roleTitle: e.roleTitle,
        company: e.company,
        period: e.period,
        location: e.location || 'Singapore',
        bullets: e.bullets,
      })),
      sourceFileName: v2.sourceFileName,
      updatedAt: v2.updatedAt,
    };

    const suggested = expandAdjacentJobProfiles(baseCv, []);
    const names = suggested.map((s) => s.name);
    const roleTitles = suggested.flatMap((s) => s.roleTitles);

    expect(names).not.toContain('AI & ML Platform Engineer');
    expect(roleTitles).not.toContain('AI Platform Engineer');
    expect(names.some((n) => /Database|Cloud|Infrastructure/i.test(n))).toBe(true);
  });

  it('preserves hyperlinks from .rels, <w:numPr> bullets, international dates, and two-line company headers', () => {
    const entries = new Map<string, string>([
      ['word/_rels/document.xml.rels', '<Relationships><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://linkedin.com/in/alex-dba" TargetMode="External"/></Relationships>'],
      ['word/document.xml', `
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <w:body>
            <w:p><w:r><w:t>Alex Tan</w:t></w:r></w:p>
            <w:p><w:hyperlink r:id="rId9"><w:r><w:t>LinkedIn</w:t></w:r></w:hyperlink></w:p>
            <w:p><w:r><w:t>Work History</w:t></w:r></w:p>
            <w:p><w:r><w:t>Helios Financial | Singapore</w:t></w:r></w:p>
            <w:p><w:r><w:t>Lead Database Administrator | 08/2018 – Heute</w:t></w:r></w:p>
            <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Automated Azure SQL failover testing and evaluation activities across 400 clusters.</w:t></w:r></w:p>
          </w:body>
        </w:document>
      `],
    ]);

    const tier0 = unpackWordXmlMap(entries);
    expect(tier0.links[0]?.url).toBe('https://linkedin.com/in/alex-dba');
    expect(tier0.plainText).toContain('- Automated Azure SQL failover testing');

    const parsed = parseCvTier1(tier0, 'alex_tan.docx');
    expect(parsed.contact.linkedinUrl).toBe('https://linkedin.com/in/alex-dba');
    expect(parsed.experiences).toHaveLength(1);
    expect(parsed.experiences[0]?.company).toBe('Helios Financial');
    expect(parsed.experiences[0]?.location).toBe('Singapore');
    expect(parsed.experiences[0]?.roleTitle).toBe('Lead Database Administrator');
    expect(parsed.experiences[0]?.startDate).toBe('2018-08');
    expect(parsed.experiences[0]?.isCurrent).toBe(true);
    expect(parsed.skills).not.toContain('LLM Evals');

    const range = parseDateRange('Aug 2018 — Current');
    expect(range?.startDate).toBe('2018-08');
    expect(range?.isCurrent).toBe(true);
  });
});
