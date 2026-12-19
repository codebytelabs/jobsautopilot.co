import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFStream } from 'pdf-lib';

const DEFAULT_MAX_PAGES = 2;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const PDF_HEADER = '%PDF-';

const SCORE_VALID_PDF = 40;
const SCORE_TEXT_LAYER = 30;
const SCORE_PAGE_BUDGET = 20;
const SCORE_SIZE_LIMIT = 10;

export interface PdfAtsVerifyOptions {
  readonly maxPages?: number;
  readonly maxBytes?: number;
}

export interface PdfAtsVerificationResult {
  readonly validPdf: boolean;
  readonly pageCount: number;
  readonly withinPageBudget: boolean;
  readonly hasReadableTextLayer: boolean;
  readonly byteSize: number;
  readonly withinSizeLimit: boolean;
  readonly atsScore: number;
  readonly status: 'pass' | 'warn';
  readonly warnings: readonly string[];
}

interface PageInspectionSummary {
  readonly hasFontResource: boolean;
  readonly hasNonEmptyContent: boolean;
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PDF_HEADER.length) return false;
  for (let i = 0; i < PDF_HEADER.length; i += 1) {
    if (bytes[i] !== PDF_HEADER.charCodeAt(i)) return false;
  }
  return true;
}

function hasRawFontMarker(bytes: Uint8Array): boolean {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  return /\/Font\b|\/BaseFont\b/.test(latin1);
}

function streamHasBytes(obj: unknown): boolean {
  if (obj instanceof PDFRawStream) return obj.contents.byteLength > 0;
  if (obj instanceof PDFStream) return obj.getContentsSize() > 0;
  return false;
}

function pageHasContentStream(doc: PDFDocument, pageNode: PDFDict): boolean {
  const rawContents = pageNode.get(PDFName.of('Contents'));
  if (!rawContents) return false;
  const lookedUp = doc.context.lookup(rawContents);
  if (lookedUp instanceof PDFArray) {
    for (let i = 0; i < lookedUp.size(); i += 1) {
      if (streamHasBytes(doc.context.lookup(lookedUp.get(i)))) return true;
    }
    return false;
  }
  return streamHasBytes(lookedUp);
}

function pageHasFontDict(doc: PDFDocument, pageNode: PDFDict): boolean {
  const rawResources = pageNode.get(PDFName.of('Resources'));
  const resources = rawResources ? doc.context.lookupMaybe(rawResources, PDFDict) : undefined;
  if (!resources) return false;
  const rawFonts = resources.get(PDFName.of('Font'));
  const fonts = rawFonts ? doc.context.lookupMaybe(rawFonts, PDFDict) : undefined;
  return Boolean(fonts && fonts.keys().length > 0);
}

function inspectPages(doc: PDFDocument): PageInspectionSummary {
  let hasFontResource = false;
  let hasNonEmptyContent = false;
  for (const page of doc.getPages()) {
    if (!hasFontResource && pageHasFontDict(doc, page.node)) hasFontResource = true;
    if (!hasNonEmptyContent && pageHasContentStream(doc, page.node)) hasNonEmptyContent = true;
    if (hasFontResource && hasNonEmptyContent) break;
  }
  return { hasFontResource, hasNonEmptyContent };
}

function buildInvalidPdfResult(byteSize: number, withinSizeLimit: boolean, reason: string): PdfAtsVerificationResult {
  return {
    validPdf: false,
    pageCount: 0,
    withinPageBudget: false,
    hasReadableTextLayer: false,
    byteSize,
    withinSizeLimit,
    atsScore: 0,
    status: 'warn',
    warnings: [reason],
  };
}

function scoreAndBuildResult(input: {
  readonly pageCount: number;
  readonly maxPages: number;
  readonly byteSize: number;
  readonly maxBytes: number;
  readonly hasReadableTextLayer: boolean;
}): PdfAtsVerificationResult {
  const warnings: string[] = [];
  const withinPageBudget = input.pageCount >= 1 && input.pageCount <= input.maxPages;
  const withinSizeLimit = input.byteSize > 0 && input.byteSize <= input.maxBytes;
  let atsScore = SCORE_VALID_PDF;

  if (input.hasReadableTextLayer) atsScore += SCORE_TEXT_LAYER;
  else warnings.push('No readable text layer or font dictionary detected.');

  if (withinPageBudget) atsScore += SCORE_PAGE_BUDGET;
  else if (input.pageCount < 1) warnings.push('PDF contains zero pages.');
  else warnings.push(`Page count (${input.pageCount}) exceeds ATS budget of ${input.maxPages}.`);

  if (withinSizeLimit) atsScore += SCORE_SIZE_LIMIT;
  else warnings.push(`PDF size (${input.byteSize} bytes) exceeds limit of ${input.maxBytes} bytes.`);

  return {
    validPdf: true,
    pageCount: input.pageCount,
    withinPageBudget,
    hasReadableTextLayer: input.hasReadableTextLayer,
    byteSize: input.byteSize,
    withinSizeLimit,
    atsScore,
    status: warnings.length === 0 ? 'pass' : 'warn',
    warnings,
  };
}

/** Deterministically verifies an exported PDF's structure, page budget, font/text layer, and byte size for ATS safety. */
export async function verifyExportedPdfAts(
  pdfBytes: Uint8Array,
  options: PdfAtsVerifyOptions = {},
): Promise<PdfAtsVerificationResult> {
  const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const byteSize = pdfBytes.byteLength;
  const withinSizeLimit = byteSize > 0 && byteSize <= maxBytes;

  if (!hasPdfHeader(pdfBytes)) {
    return buildInvalidPdfResult(byteSize, withinSizeLimit, 'Missing valid %PDF- file header.');
  }

  let pageCount: number;
  let pageSummary: PageInspectionSummary;
  try {
    const doc = await PDFDocument.load(pdfBytes);
    pageCount = doc.getPageCount();
    pageSummary = inspectPages(doc);
  } catch {
    return buildInvalidPdfResult(byteSize, withinSizeLimit, 'PDF structure could not be parsed.');
  }

  const hasReadableTextLayer =
    pageSummary.hasNonEmptyContent && (pageSummary.hasFontResource || hasRawFontMarker(pdfBytes));

  return scoreAndBuildResult({
    pageCount,
    maxPages,
    byteSize,
    maxBytes,
    hasReadableTextLayer,
  });
}
