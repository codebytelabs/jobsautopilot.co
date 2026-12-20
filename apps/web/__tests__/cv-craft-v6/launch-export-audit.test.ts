// @vitest-environment node
import crypto from 'node:crypto';
import { inflateRawSync, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import { generateDocxBuffer } from '@ja/core/server/docx';
import { generatePdfBuffer } from '@ja/core/server/pdf';
import {
  buildCanonicalCvDocument,
  compileLatexCv,
  compileMarkdownCv,
  compilePrintHtmlCv,
  compileRenderCvYaml,
  restitchCvForJob,
} from '@ja/core/tailoring';
import type { CvVisualTheme } from '@ja/core/types';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';
import { buildTailoredDocxPayload } from '../../src/lib/cv/build-docx-payload';

const THEMES: readonly CvVisualTheme[] = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];
const ARCHETYPES = Object.keys(CV_ARCHETYPES) as CanonicalArchetypeId[];

const FORBIDDEN_SNIPPETS = [
  'candidate@jobsautopilot.co',
  '000-0000',
  'Tailored for ',
  'Verified strengths:',
  'Compensation:',
  'Visa: Sponsorship required',
  'Work rights:',
  'Notice period:',
  'Nationality:',
];

function parsePdfMediaBox(pdfBytes: Uint8Array): { readonly width: number; readonly height: number } {
  const mediaBoxRe = /\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/;
  const buf = Buffer.from(pdfBytes);
  const direct = buf.toString('latin1').match(mediaBoxRe);
  if (direct) return { width: Number(direct[3]) - Number(direct[1]), height: Number(direct[4]) - Number(direct[2]) };

  const latin1 = buf.toString('latin1');
  let pos = 0;
  while ((pos = latin1.indexOf('stream', pos)) !== -1) {
    let start = pos + 6;
    if (latin1[start] === '\r' && latin1[start + 1] === '\n') start += 2;
    else if (latin1[start] === '\n' || latin1[start] === '\r') start += 1;
    const end = latin1.indexOf('endstream', start);
    if (end === -1) break;
    pos = end + 9;
    let slice = buf.subarray(start, end);
    if (slice.length > 0 && slice[slice.length - 1] === 0x0a) slice = slice.subarray(0, -1);
    if (slice.length > 0 && slice[slice.length - 1] === 0x0d) slice = slice.subarray(0, -1);
    try {
      const m = inflateSync(slice).toString('latin1').match(mediaBoxRe);
      if (m) return { width: Number(m[3]) - Number(m[1]), height: Number(m[4]) - Number(m[2]) };
    } catch { /* non-FlateDecode stream */ }
  }
  throw new Error('Missing /MediaBox in generated PDF');
}

function extractDocxXmlEntry(zipBuf: Buffer, entryName: string): string {
  let offset = 0;
  while (offset + 30 <= zipBuf.length) {
    if (zipBuf.readUInt32LE(offset) !== 0x04034b50) break;
    const method = zipBuf.readUInt16LE(offset + 8);
    const compressedSize = zipBuf.readUInt32LE(offset + 18);
    const fileNameLen = zipBuf.readUInt16LE(offset + 26);
    const extraLen = zipBuf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const name = zipBuf.subarray(nameStart, nameStart + fileNameLen).toString('utf8');
    const dataStart = nameStart + fileNameLen + extraLen;
    const dataEnd = dataStart + compressedSize;
    if (name === entryName) {
      const raw = zipBuf.subarray(dataStart, dataEnd);
      return (method === 8 ? inflateRawSync(raw) : raw).toString('utf8');
    }
    offset = dataEnd;
  }
  throw new Error(`ZIP entry not found: ${entryName}`);
}

function xmlToPlainText(xml: string): string {
  return xml
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function assertCleanText(text: string, label: string): void {
  for (const snippet of FORBIDDEN_SNIPPETS) {
    expect(text, `${label} leaked forbidden snippet: ${snippet}`).not.toContain(snippet);
  }
}

describe('LR-05 full theme × archetype export matrix audit', () => {
  it('audits all 40 theme × archetype combinations across PDF, DOCX, LaTeX, HTML, MD, and YAML', async () => {
    const { baseCv, loops, jobs, applications, answerVault } = INITIAL_AUTOPILOT_STATE;
    const populatedVault = {
      ...answerVault,
      workAuthorizationSummary: 'Singapore Citizen',
      requireSponsorshipDefault: true,
      noticePeriodLabel: '30 days',
      compensationExpectation: 'SGD 200k',
      optionalNationality: 'Singapore',
    };
    const app = applications[0]!;
    const loop = loops[0]!;
    const job = jobs[0]!;
    const packet = restitchCvForJob(baseCv, loop, job);
    const firstBulletNumber = baseCv.experiences[0]?.bullets[0]?.match(/\d[\d.,]*%?/)?.[0];
    const themePdfDigests = new Set<string>();
    let combinations = 0;

    for (const theme of THEMES) {
      for (const archetype of ARCHETYPES) {
        const policy = CV_ARCHETYPES[archetype];
        const expectedPaper = policy.paperSize;
        const doc = buildCanonicalCvDocument({ baseCv, packet, archetype, theme, vault: populatedVault });
        expect(doc.summary).toBeTruthy();
        expect(doc.complianceItems).toEqual([]);

        const payload = buildTailoredDocxPayload(app, baseCv, { archetype, theme, vault: populatedVault });
        const pdfBytes = await generatePdfBuffer(payload, { paperSize: expectedPaper, theme, useSandbox: false });
        expect(Buffer.from(pdfBytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
        expect(pdfBytes.byteLength).toBeGreaterThan(1500);

        const mediaBox = parsePdfMediaBox(pdfBytes);
        if (expectedPaper === 'letter') {
          expect(Math.abs(mediaBox.width - 612)).toBeLessThanOrEqual(2);
          expect(Math.abs(mediaBox.height - 792)).toBeLessThanOrEqual(2);
        } else {
          expect(Math.abs(mediaBox.width - 595.28)).toBeLessThanOrEqual(2);
          expect(Math.abs(mediaBox.height - 841.89)).toBeLessThanOrEqual(2);
        }
        if (archetype === 'americas_letter') {
          themePdfDigests.add(crypto.createHash('sha256').update(pdfBytes).digest('hex'));
        }

        const docxBytes = await generateDocxBuffer(doc, { theme });
        expect(docxBytes[0]).toBe(0x50);
        expect(docxBytes[1]).toBe(0x4b);
        expect(docxBytes.byteLength).toBeGreaterThan(4000);

        const docXml = extractDocxXmlEntry(docxBytes, 'word/document.xml');
        const pgSzTag = docXml.match(/<w:pgSz\b[^>]*>/);
        expect(pgSzTag, `missing w:pgSz for ${archetype}/${theme}`).not.toBeNull();
        const pgW = Number(pgSzTag![0].match(/w:w="(\d+)"/)?.[1]);
        const pgH = Number(pgSzTag![0].match(/w:h="(\d+)"/)?.[1]);
        if (expectedPaper === 'letter') {
          expect(Math.abs(pgW - 12240)).toBeLessThanOrEqual(20);
          expect(Math.abs(pgH - 15840)).toBeLessThanOrEqual(20);
        } else {
          expect(Math.abs(pgW - 11906)).toBeLessThanOrEqual(20);
          expect(Math.abs(pgH - 16838)).toBeLessThanOrEqual(20);
        }
        const docxText = xmlToPlainText(docXml);
        expect(docxText.toLowerCase()).toContain(doc.contact.fullName.toLowerCase());
        expect(docxText).toContain(doc.contact.headline);
        expect(docxText).toContain(doc.summary!.slice(0, 40));
        if (firstBulletNumber) expect(docxText).toContain(firstBulletNumber);
        assertCleanText(docxText, `docx:${archetype}/${theme}`);

        const compilerInput = { baseCv, loop, packet, archetype, theme, vault: populatedVault };
        const tex = compileLatexCv(compilerInput);
        const html = compilePrintHtmlCv(compilerInput);
        const md = compileMarkdownCv(compilerInput);
        const yaml = compileRenderCvYaml(doc);
        expect(tex).toContain('{titlesec}');
        expect(tex).toContain('\\resumeSubheading');
        expect(html).toContain('<!DOCTYPE html>');
        expect(html).toContain('@page');
        expect(yaml).toContain('cv:');
        expect(yaml).toContain('design:');
        assertCleanText(tex, `tex:${archetype}/${theme}`);
        assertCleanText(html, `html:${archetype}/${theme}`);
        assertCleanText(md, `md:${archetype}/${theme}`);
        assertCleanText(yaml, `yaml:${archetype}/${theme}`);
        combinations += 1;
      }
    }

    expect(combinations).toBe(THEMES.length * ARCHETYPES.length);
    expect(themePdfDigests.size).toBe(THEMES.length);
  }, 60_000);
});
