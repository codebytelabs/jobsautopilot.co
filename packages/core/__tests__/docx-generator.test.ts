import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateDocxBuffer, type DocxResumePayload } from '../src/docx/generator';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import type { BaseCvProfile, CountryPackId } from '../src/types';
import { type CvVisualTheme } from '../src/types/studio-v3';

const ALL_THEMES: readonly CvVisualTheme[] = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];
const ALL_PACKS: readonly CountryPackId[] = ['us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena'];

describe('docx generator', () => {
  it('writes Letter for the US pack and keeps the contact line', async () => {
    const { docXml } = await unpackDocx(await generateDocxBuffer(samplePayload('us', 'Built compilers')));
    expect(docXml).toContain('w:w="12240"');
    expect(docXml).toContain('Built compilers');
    expect(docXml).toContain('ada@example.com');
  });

  it('writes A4 for the UK pack', async () => {
    const { docXml } = await unpackDocx(await generateDocxBuffer(samplePayload('uk', 'London delivery')));
    expect(docXml).toContain('w:w="11906"');
    expect(docXml).toContain('London delivery');
  });

  it('keeps Arabic text for gulf_mena', async () => {
    const { docXml } = await unpackDocx(await generateDocxBuffer(samplePayload('gulf_mena', 'مهندس برمجيات')));
    expect(docXml).toContain('مهندس برمجيات');
    expect(recall(docXml, ['مهندس برمجيات', 'ada@example.com'])).toBeGreaterThanOrEqual(0.98);
  });

  it('sets 0.55-0.65in margins, right-aligned tab-stop dates, section rules, and hanging bullets', async () => {
    const { docXml } = await unpackDocx(await generateDocxBuffer(richPayload('us', 'classic_engineering')));
    expect(docXml).toContain('w:top="792"');
    expect(docXml).toContain('w:left="792"');
    expect(docXml).not.toContain('w:top="1440"');
    expect(docXml).toContain('w:val="right" w:pos="10656"');
    expect(docXml).toContain('<w:tab/>');
    expect(docXml).toContain('<w:pBdr>');
    expect(docXml).toContain('<w:bottom ');
    expect(docXml).toContain('w:left="360" w:hanging="180"');
    expect(docXml).not.toContain('<w:tbl>');
  });

  it('places Experience before Education across all 8 country packs even if Education appears first', async () => {
    for (const pack of ALL_PACKS) {
      const p = richPayload(pack, 'classic_engineering');
      const flipped = { ...p, sections: [...p.sections].reverse() };
      const { docXml } = await unpackDocx(await generateDocxBuffer(flipped));
      expect(docXml.indexOf('EXPERIENCE')).toBeGreaterThan(-1);
      expect(docXml.indexOf('EDUCATION')).toBeGreaterThan(-1);
      expect(docXml.indexOf('EXPERIENCE')).toBeLessThan(docXml.indexOf('EDUCATION'));
    }
  });

  it('renders bold skill category prefixes and clickable hyperlinks without placeholder contacts', async () => {
    const omitContact = { ...richPayload('us', 'modern_minimal'), contact: { full_name: 'Ada Lovelace', location: 'Boston', linkedinUrl: 'linkedin.com/in/adalovelace', githubUrl: 'github.com/adalovelace' } };
    const { docXml, relsXml } = await unpackDocx(await generateDocxBuffer(omitContact));
    expect(docXml).not.toContain('candidate@jobsautopilot.co');
    expect(docXml).not.toContain('000-0000');
    expect(docXml).toContain('Languages: ');
    expect(docXml).toContain('Go, TypeScript');
    expect(docXml).toContain('<w:hyperlink ');
    expect(relsXml).toContain('https://linkedin.com/in/adalovelace');
    expect(relsXml).toContain('https://github.com/adalovelace');

    const withEmail = await unpackDocx(await generateDocxBuffer(richPayload('us', 'modern_minimal')));
    expect(withEmail.relsXml).toContain('mailto:ada@example.com');
  });

  it('produces 5 distinct themed outputs with theme-specific margins and colors', async () => {
    const xmlByTheme = new Map<CvVisualTheme, string>();
    for (const theme of ALL_THEMES) {
      const { docXml } = await unpackDocx(await generateDocxBuffer(richPayload('us', theme)));
      xmlByTheme.set(theme, docXml);
    }
    expect(new Set(xmlByTheme.values()).size).toBe(5);
    expect(xmlByTheme.get('executive_international')).toContain('1B365D');
    expect(xmlByTheme.get('executive_international')).toContain('w:top="936"');
    expect(xmlByTheme.get('modern_minimal')).toContain('w:top="765"');
    expect(xmlByTheme.get('modern_minimal')).toContain('w:line="360"');
    expect(xmlByTheme.get('harvard_finance')).toContain('w:top="765"');
    expect(xmlByTheme.get('harvard_finance')).toContain('404040');
  });

  it('resolves global_universal_a4 CanonicalCvDocument to exact A4 dimensions (11906x16838)', async () => {
    const baseCv: BaseCvProfile = {
      fullName: 'Alex Rivera',
      headline: 'Staff Platform Engineer',
      location: 'Remote',
      email: 'alex.rivera@example.com',
      phone: '+1 (415) 555-0194',
      linkedinUrl: 'linkedin.com/in/alexrivera',
      summary: 'Distributed systems engineer.',
      skills: ['Go', 'TypeScript', 'Kubernetes', 'PostgreSQL'],
      education: 'B.S. Computer Science, UT Austin',
      languages: ['English'],
      experiences: [{
        id: 'e1', roleTitle: 'Staff Engineer', company: 'CloudCore', location: 'Austin, TX', period: '2022 - Present',
        bullets: ['Scaled Go services to 42% higher throughput.'],
      }],
      sourceFileName: 'alex.pdf',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const canonicalA4 = buildCanonicalCvDocument({ baseCv, archetype: 'global_universal_a4', theme: 'executive_international' });
    const { docXml, relsXml } = await unpackDocx(await generateDocxBuffer(canonicalA4));
    expect(docXml).toContain('w:w="11906"');
    expect(docXml).toContain('w:h="16838"');
    expect(docXml).toContain('1B365D');
    expect(docXml.indexOf('EXPERIENCE')).toBeLessThan(docXml.indexOf('EDUCATION'));
    expect(relsXml).toContain('mailto:alex.rivera@example.com');
    expect(relsXml).toContain('https://linkedin.com/in/alexrivera');
  });
});

function samplePayload(country: DocxResumePayload['country_pack'], line: string): DocxResumePayload {
  return {
    country_pack: country,
    contact: { full_name: 'Ada Lovelace', email: 'ada@example.com', phone: '+1 555 0100', location: 'Boston' },
    sections: [{ key: 'summary', heading: 'Summary', paragraphs: [line], entries: [] }],
  };
}

function richPayload(country: DocxResumePayload['country_pack'], theme: CvVisualTheme): DocxResumePayload {
  return {
    country_pack: country,
    theme,
    contact: {
      full_name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '+1 555 0100',
      location: 'Boston, MA',
      linkedinUrl: 'linkedin.com/in/adalovelace',
    },
    sections: [
      { key: 'summary', heading: 'Summary', paragraphs: ['Analytical systems engineer.'], entries: [] },
      { key: 'skills', heading: 'Skills', paragraphs: ['Languages: Go, TypeScript, Python'], entries: [] },
      {
        key: 'experience',
        heading: 'Experience',
        paragraphs: [],
        entries: [{
          title: 'Principal Engineer',
          subtitle: 'Analytical Engines · London',
          meta: '2021 - Present',
          paragraphs: [],
          bullets: ['Designed compiler backend with 3x throughput.'],
        }],
      },
      { key: 'education', heading: 'Education', paragraphs: ['B.S. Mathematics, University of London'], entries: [] },
    ],
  };
}

async function unpackDocx(buffer: Buffer): Promise<{ readonly docXml: string; readonly relsXml: string }> {
  const dir = mkdtempSync(join(tmpdir(), 'ja-docx-'));
  const file = join(dir, 'cv.docx');
  writeFileSync(file, buffer);
  const docXml = execFileSync('unzip', ['-p', file, 'word/document.xml'], { encoding: 'utf8' });
  const relsXml = execFileSync('unzip', ['-p', file, 'word/_rels/document.xml.rels'], { encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return { docXml, relsXml };
}

function recall(xml: string, tokens: readonly string[]): number {
  const hits = tokens.filter((token) => xml.includes(token)).length;
  return hits / tokens.length;
}
