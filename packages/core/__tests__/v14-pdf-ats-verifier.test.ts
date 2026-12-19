import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { renderPdfExportResult, verifyExportedPdfAts } from '../src/server/pdf';

async function createTextPdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pageCount; i += 1) {
    const page = doc.addPage([612, 792]);
    page.drawText(`Page ${i + 1} - Candidate Resume Content`, { x: 50, y: 740, size: 12, font });
  }
  return doc.save();
}

describe('verifyExportedPdfAts (V14-04)', () => {
  it('passes valid generated CV PDF with atsScore >= 90 and status pass', async () => {
    const generated = await renderPdfExportResult(
      {
        country_pack: 'us',
        contact: {
          full_name: 'Jordan Lee',
          email: 'jordan@example.com',
          phone: '+1 555 0100',
          location: 'Austin, TX',
        },
        sections: [
          {
            key: 'summary',
            heading: 'Summary',
            paragraphs: ['Staff backend engineer focused on reliable distributed systems.'],
            entries: [],
          },
          {
            key: 'experience',
            heading: 'Experience',
            paragraphs: [],
            entries: [
              {
                title: 'Staff Software Engineer',
                subtitle: 'Acme Corp',
                meta: '2022 - Present',
                paragraphs: [],
                bullets: ['Reduced API p99 latency by 38% across checkout services.'],
              },
            ],
          },
        ],
      },
      { useSandbox: false },
    );

    const result = await verifyExportedPdfAts(generated.buffer);
    expect(result.validPdf).toBe(true);
    expect(result.pageCount).toBeGreaterThanOrEqual(1);
    expect(result.withinPageBudget).toBe(true);
    expect(result.hasReadableTextLayer).toBe(true);
    expect(result.withinSizeLimit).toBe(true);
    expect(result.atsScore).toBeGreaterThanOrEqual(90);
    expect(result.status).toBe('pass');
    expect(result.warnings).toEqual([]);
  });

  it('fails gracefully for empty and corrupted byte arrays', async () => {
    const empty = await verifyExportedPdfAts(new Uint8Array());
    expect(empty.validPdf).toBe(false);
    expect(empty.status).toBe('warn');
    expect(empty.atsScore).toBe(0);
    expect(empty.warnings.length).toBeGreaterThan(0);

    const fakeHeader = new TextEncoder().encode('%PDF-1.7\ncorrupted-body-not-valid');
    const corrupt = await verifyExportedPdfAts(fakeHeader);
    expect(corrupt.validPdf).toBe(false);
    expect(corrupt.status).toBe('warn');
    expect(corrupt.atsScore).toBe(0);
    expect(corrupt.warnings[0]).toContain('parsed');
  });

  it('warns when a valid PDF exceeds the 2-page ATS budget', async () => {
    const threePages = await createTextPdf(3);
    const result = await verifyExportedPdfAts(threePages);
    expect(result.validPdf).toBe(true);
    expect(result.pageCount).toBe(3);
    expect(result.withinPageBudget).toBe(false);
    expect(result.hasReadableTextLayer).toBe(true);
    expect(result.status).toBe('warn');
    expect(result.warnings.some((w) => w.includes('Page count'))).toBe(true);
  });

  it('warns when a PDF has no font or readable text layer', async () => {
    const blankDoc = await PDFDocument.create();
    blankDoc.addPage([612, 792]);
    const blankBytes = await blankDoc.save();

    const result = await verifyExportedPdfAts(blankBytes);
    expect(result.validPdf).toBe(true);
    expect(result.hasReadableTextLayer).toBe(false);
    expect(result.status).toBe('warn');
    expect(result.warnings.some((w) => w.includes('readable text layer'))).toBe(true);
  });

  it('warns when byte size exceeds maxBytes option', async () => {
    const onePage = await createTextPdf(1);
    const result = await verifyExportedPdfAts(onePage, { maxBytes: 10 });
    expect(result.validPdf).toBe(true);
    expect(result.withinSizeLimit).toBe(false);
    expect(result.status).toBe('warn');
    expect(result.warnings.some((w) => w.includes('exceeds limit'))).toBe(true);
  });
});
