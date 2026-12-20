import { PDFDocument } from 'pdf-lib';
import type { DocxResumePayload } from '../docx/generator';
import {
  resolveVisualTheme,
  type CanonicalCvDocument,
  type PageDensity,
} from '../tailoring/cv-document';
import { compileCustomTypstForTheme, compileRenderCvYaml } from '../tailoring/rendercv-yaml';
import type { CvVisualTheme } from '../types/studio-v3';
import { normalizePdfText, resolveFonts, type PdfCursor } from './pdf-layout';
import { baseCvLikeToCanonical, docxPayloadToCanonical, isBaseCvLike, isCanonicalDocument } from './pdf-normalize';
import { getThemeMargins, renderCanonicalDocument } from './pdf-themes';
import { compileRenderCvSandbox, tryRenderCvSandbox, type RenderCvSandboxResult } from './rendercv-client';

export type TailoredDocxPayload = DocxResumePayload;

export type PdfExportRenderer = 'rendercv-typst' | 'pdf-lib-fontkit';

export interface PdfExportResult {
  readonly buffer: Uint8Array;
  readonly pageCount: number;
  readonly renderer: PdfExportRenderer;
}

export interface PdfExportOptions {
  readonly paperSize?: 'letter' | 'A4';
  readonly theme?: CvVisualTheme | string;
  readonly pageDensity?: PageDensity;
  readonly useSandbox?: boolean;
  readonly sandboxRenderer?: (doc: CanonicalCvDocument) => Promise<Uint8Array | null>;
}

const PAPER_DIMENSIONS: Record<'letter' | 'A4', readonly [number, number]> = {
  letter: [612, 792],
  A4: [595.28, 841.89],
};

function resolveTargetPages(doc: CanonicalCvDocument): number | undefined {
  if (doc.pageDensity === '1_page_compact') return 1;
  if (doc.pageDensity === '2_page_balanced') return 2;
  if (doc.pageDensity === 'auto' || !doc.pageDensity) return doc.experiences.length >= 4 ? 2 : 1;
  return undefined;
}

async function countPdfPages(bytes: Uint8Array): Promise<number> {
  try {
    const loaded = await PDFDocument.load(bytes);
    return Math.max(1, loaded.getPageCount());
  } catch {
    return 1;
  }
}

async function trySandboxBridge(doc: CanonicalCvDocument, options: PdfExportOptions): Promise<RenderCvSandboxResult | null> {
  if (options.useSandbox === false) return null;
  if (options.sandboxRenderer) {
    const bytes = await options.sandboxRenderer(doc);
    if (!bytes) return null;
    return { pdfBytes: bytes, pageCount: await countPdfPages(bytes), renderer: 'rendercv-typst' };
  }
  try {
    const typstSource = compileCustomTypstForTheme(doc);
    if (typstSource && process.env.RENDERCV_SANDBOX_URL?.trim()) {
      const targetPages = resolveTargetPages(doc);
      const customRes = await compileRenderCvSandbox({
        kind: 'typst', typstSource, paperSize: doc.paperSize,
        ...(targetPages !== undefined ? { targetPages } : {}),
      });
      if (customRes) return customRes;
    }
    const yaml = compileRenderCvYaml(doc);
    const bytes = await tryRenderCvSandbox(yaml, doc.paperSize);
    if (!bytes) return null;
    return { pdfBytes: bytes, pageCount: await countPdfPages(bytes), renderer: 'rendercv-typst' };
  } catch {
    return null;
  }
}

/** Renders a CV to PDF with metadata `{ buffer, pageCount, renderer }` (Typst sandbox or standalone pdf-lib + fontkit). */
export async function renderPdfExportResult(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<PdfExportResult> {
  const baseDoc = isCanonicalDocument(input)
    ? input
    : isBaseCvLike(input)
      ? baseCvLikeToCanonical(input, options)
      : docxPayloadToCanonical(input, options);
  const docModel: CanonicalCvDocument = {
    ...baseDoc,
    theme: resolveVisualTheme(options.theme ?? baseDoc.theme),
    paperSize: options.paperSize ?? baseDoc.paperSize,
    ...(options.pageDensity ? { pageDensity: options.pageDensity } : {}),
  };
  const sandboxResult = await trySandboxBridge(docModel, options);
  if (sandboxResult) {
    return { buffer: sandboxResult.pdfBytes, pageCount: sandboxResult.pageCount, renderer: sandboxResult.renderer };
  }
  const [width, height] = PAPER_DIMENSIONS[docModel.paperSize];
  const { marginX, marginY } = getThemeMargins(docModel.theme, docModel.pageDensity);
  const pdf = await PDFDocument.create();
  const fonts = await resolveFonts(pdf, docModel.theme);
  pdf.setTitle(normalizePdfText(docModel.contact.fullName, fonts.regular, fonts.hasCustomFont) || 'Resume');
  const page = pdf.addPage([width, height]);
  const cursor: PdfCursor = { doc: pdf, page, y: height - marginY, width, height, marginX, marginY, fonts };
  renderCanonicalDocument(cursor, docModel, docModel.pageDensity);
  const buffer = await pdf.save();
  return { buffer, pageCount: pdf.getPageCount(), renderer: 'pdf-lib-fontkit' };
}

export async function generateCvPdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  return (await renderPdfExportResult(input, options)).buffer;
}

export async function generatePdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  return generateCvPdfBuffer(input, options);
}

export {
  generateCoverLetterPdfBuffer,
  renderCoverLetterPdf,
  type CoverLetterPdfInput,
  type CoverLetterPdfResult,
} from './cover-letter-pdf';

export {
  verifyExportedPdfAts,
  type PdfAtsVerificationResult,
  type PdfAtsVerifyOptions,
} from './pdf-ats-verifier';
