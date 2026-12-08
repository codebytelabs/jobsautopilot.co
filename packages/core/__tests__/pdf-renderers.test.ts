import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { generateDocx, type DocxResumePayload } from '../src/docx/generator';
import { generateCvPdfBuffer, renderPdfExportResult } from '../src/server/pdf';
import { buildCanonicalCvDocument, resolveVisualTheme } from '../src/tailoring/cv-document';
import type { BaseCvProfile } from '../src/types/autopilot';
import { upgradeBaseCvToV2 } from '../src/types/cv-canonical';

const THEME_ALIASES = ['harvard_classic', 'minimalist_clean', 'sb2nov', 'engineeringresumes', 'classic'] as const;

const payload = {
  fullName: 'Alex Rivera', headline: 'Staff Engineer', location: 'SF', email: 'a@example.com',
  linkedinUrl: 'linkedin.com/in/alexrivera',
  summary: 'Built **fast** systems — with résumé • accents.',
  skills: ['Go', 'TypeScript'], languages: ['English (Native)'],
  experiences: [{ id: '1', roleTitle: 'Engineer', company: 'Acme', period: '2020 – Present', bullets: ['Shipped **things** at scale.'] }],
} as unknown as DocxResumePayload;

async function inspectPdfMeta(bytes: Uint8Array): Promise<{ baseFonts: string[]; uris: string[]; streams: string[] }> {
  const doc = await PDFDocument.load(bytes);
  const [baseFonts, uris, streams]: [string[], string[], string[]] = [[], [], []];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) streams.push(inflateSync(obj.contents).toString('latin1'));
    else if (obj instanceof PDFDict) {
      const bf = obj.get(PDFName.of('BaseFont'));
      if (bf) baseFonts.push(bf.toString());
      const action = obj.get(PDFName.of('A'));
      if (action instanceof PDFDict) {
        const uriObj = action.get(PDFName.of('URI'));
        if (uriObj instanceof PDFString) uris.push(uriObj.decodeText());
      }
    }
  }
  return { baseFonts, uris, streams };
}

function readDocxXml(buf: Buffer): { readonly docXml: string; readonly relsXml: string } {
  const dir = mkdtempSync(join(tmpdir(), 'ja-v805-docx-'));
  const file = join(dir, 'cv.docx');
  writeFileSync(file, buf);
  const docXml = execFileSync('unzip', ['-p', file, 'word/document.xml'], { encoding: 'utf8' });
  const relsXml = execFileSync('unzip', ['-p', file, 'word/_rels/document.xml.rels'], { encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return { docXml, relsXml };
}

describe('V8-05 renderers', () => {
  it('resolves all 5 V8 theme aliases and ats_single cleanly', () => {
    expect(resolveVisualTheme('harvard_classic')).toBe('harvard_finance');
    expect(resolveVisualTheme('minimalist_clean')).toBe('modern_minimal');
    expect(resolveVisualTheme('sb2nov')).toBe('classic_engineering');
    expect(resolveVisualTheme('engineeringresumes')).toBe('engineering_ats');
    expect(resolveVisualTheme('classic')).toBe('executive_international');
    expect(resolveVisualTheme('ats_single')).toBe('harvard_finance');
  });

  for (const theme of THEME_ALIASES) {
    it(`renders ${theme} PDF with embedded TTF fonts, links, and bold`, async () => {
      const r = await renderPdfExportResult(payload, { theme, useSandbox: false });
      expect(r.renderer).toBe('pdf-lib-fontkit');
      expect(r.pageCount).toBeGreaterThanOrEqual(1);
      expect(r.buffer.byteLength).toBeGreaterThan(10_000);
      expect((await generateCvPdfBuffer(payload, { theme, useSandbox: false })).byteLength).toBeGreaterThan(10_000);
      const { baseFonts, uris } = await inspectPdfMeta(r.buffer);
      const expectedFamily = theme === 'harvard_classic' ? 'EBGaramond' : theme === 'classic' ? 'NotoSans' : 'LiberationSerif';
      expect(baseFonts.some((f) => f.includes(expectedFamily))).toBe(true);
      expect(baseFonts.some((f) => f.includes('Bold'))).toBe(true);
      expect(uris).toContain('mailto:a@example.com');
      expect(uris).toContain('https://linkedin.com/in/alexrivera');
    });
  }

  it('handles undefined contact.location in DocxResumePayload without throwing', async () => {
    const partialPayload = {
      country_pack: 'us',
      contact: { full_name: 'Sam Lee', email: 'sam@example.com' },
      sections: [{ key: 'summary', heading: 'Summary', paragraphs: ['Built resilient APIs.'], entries: [] }],
    } as unknown as DocxResumePayload;
    const r = await renderPdfExportResult(partialPayload, { theme: 'classic', useSandbox: false });
    expect(r.renderer).toBe('pdf-lib-fontkit');
    expect(r.buffer.byteLength).toBeGreaterThan(5_000);
  });

  it('generates DOCX and restores languages, certifications, and hyperlinks', async () => {
    const buf = await generateDocx(payload, { theme: 'harvard_classic' });
    expect(buf.byteLength).toBeGreaterThan(1000);

    const rawBase: BaseCvProfile = {
      fullName: 'Alex Rivera', headline: 'Staff Engineer', location: 'SF', email: 'a@example.com',
      linkedinUrl: 'linkedin.com/in/alexrivera', summary: 'Systems builder.', skills: ['Go', 'TypeScript'],
      education: 'B.S. CS', languages: ['English (Native)', 'Spanish (B2)'],
      experiences: [{ id: '1', roleTitle: 'Engineer', company: 'Acme', location: 'SF', period: '2020 – Present', bullets: ['Shipped **fast** systems.'] }],
      sourceFileName: 'alex.pdf', updatedAt: '2026-01-01T00:00:00Z',
    };
    const v2 = upgradeBaseCvToV2(rawBase);
    const baseCv: BaseCvProfile = {
      ...rawBase,
      v2: {
        ...v2,
        certifications: [{ id: 'c1', name: 'AWS Solutions Architect', issuer: 'AWS', date: '2025', url: 'aws.amazon.com/cert' }],
      },
    };
    const canonical = buildCanonicalCvDocument({ baseCv, theme: 'minimalist_clean' });
    const { docXml, relsXml } = readDocxXml(await generateDocx(canonical));
    expect(docXml).toContain('English (Native)');
    expect(docXml).toContain('AWS Solutions Architect');
    expect(relsXml).toContain('https://linkedin.com/in/alexrivera');
    expect(relsXml).toContain('https://aws.amazon.com/cert');
  });
});
