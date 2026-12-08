import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import type { DocxResumePayload } from '../src/docx/generator';
import { generatePdfBuffer } from '../src/server/pdf';

function buildSamplePayload(bulletCount = 4): DocxResumePayload {
  const bullets = Array.from({ length: bulletCount }, (_, idx) =>
    `Bullet ${idx + 1} • Built distributed telemetry — reduced latency 34% · saved $120k/yr (José / 東京 / مهندس)`,
  );
  return {
    country_pack: 'us',
    contact: {
      full_name: 'Ada Lovelace — Staff Engineer',
      email: 'ada@example.com',
      phone: '+1 555 0100',
      location: 'Austin, TX',
    },
    sections: [
      {
        key: 'summary',
        heading: 'Summary',
        paragraphs: ['Platform engineer shipping reliable APIs — 99.99% uptime across 12 regions.'],
        entries: [],
      },
      {
        key: 'experience',
        heading: 'Experience',
        paragraphs: [],
        entries: [
          {
            title: 'Staff Platform Engineer — CloudCore',
            subtitle: 'Austin, TX',
            meta: '2022 — Present',
            paragraphs: ['Owned core ingestion and export compilers.'],
            bullets,
          },
        ],
      },
    ],
  };
}

describe('pdf generator', () => {
  it('writes a valid PDF binary with %PDF- magic header and Letter dimensions', async () => {
    const bytes = await generatePdfBuffer(buildSamplePayload(), {
      paperSize: 'letter',
      theme: 'classic_engineering',
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1500);

    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);
    const { width, height } = loaded.getPage(0).getSize();
    expect(width).toBeCloseTo(612, 1);
    expect(height).toBeCloseTo(792, 1);
  });

  it('writes ISO A4 dimensions for modern_minimal theme', async () => {
    const bytes = await generatePdfBuffer(buildSamplePayload(), {
      paperSize: 'A4',
      theme: 'modern_minimal',
    });
    const loaded = await PDFDocument.load(bytes);
    const { width, height } = loaded.getPage(0).getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('paginates across multiple pages when many bullets are provided', async () => {
    const bytes = await generatePdfBuffer(buildSamplePayload(45), {
      paperSize: 'A4',
      theme: 'executive_international',
    });
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it('sanitizes Unicode bullets, dashes, and non-Latin-1 scripts without throwing', async () => {
    const payload = buildSamplePayload(2);
    payload.sections[0]?.paragraphs.push('“Quoted” ‘text’ … • — – · € ₹ 日本語 العربية 🚀');
    const bytes = await generatePdfBuffer(payload, {
      paperSize: 'letter',
      theme: 'modern_minimal',
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
  });
});
