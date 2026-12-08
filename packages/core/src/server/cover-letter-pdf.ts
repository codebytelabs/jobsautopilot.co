import { PDFDocument, rgb, type RGB } from 'pdf-lib';
import { resolveVisualTheme } from '../tailoring/cv-document';
import type { CvVisualTheme } from '../types/studio-v3';
import {
  drawContactSegments,
  drawRichTextLines,
  drawRule,
  drawTextLines,
  ensureSpace,
  normalizePdfText,
  resolveFonts,
  type ContactSegment,
  type PdfCursor,
} from './pdf-layout';
import { getThemeMargins } from './pdf-themes';

export interface CoverLetterPdfInput {
  readonly candidateName: string;
  readonly headline?: string | undefined;
  readonly contactLine?: string | undefined;
  readonly email?: string | undefined;
  readonly phone?: string | undefined;
  readonly location?: string | undefined;
  readonly linkedinUrl?: string | undefined;
  readonly githubUrl?: string | undefined;
  readonly portfolioUrl?: string | undefined;
  readonly company: string;
  readonly roleTitle?: string | undefined;
  readonly dateLabel?: string | undefined;
  readonly subjectLine?: string | undefined;
  readonly body: string;
  readonly theme?: CvVisualTheme | string | undefined;
  readonly paperSize?: 'letter' | 'A4' | undefined;
}

export interface CoverLetterPdfResult {
  readonly buffer: Uint8Array;
  readonly pageCount: number;
  readonly renderer: 'pdf-lib-fontkit';
}

interface CoverThemeSpec {
  readonly nameSize: number;
  readonly uppercaseName: boolean;
  readonly align: 'left' | 'center';
  readonly separator: string;
  readonly headerBar: 'none' | 'navy';
  readonly bodySize: number;
  readonly lineHeight: number;
  readonly primary: RGB;
  readonly muted: RGB;
  readonly accent: RGB;
  readonly rule: RGB;
  readonly link: RGB;
}

const PURE_BLACK = rgb(0, 0, 0);
const CHARCOAL_40 = rgb(0.251, 0.251, 0.251);
const BLACK = rgb(0.06, 0.06, 0.08);
const CHARCOAL = rgb(0.16, 0.18, 0.2);
const SLATE_900 = rgb(0.06, 0.09, 0.14);
const SLATE_600 = rgb(0.32, 0.37, 0.44);
const NAVY = rgb(0.106, 0.212, 0.365);

const PAPER_DIMENSIONS: Record<'letter' | 'A4', readonly [number, number]> = {
  letter: [612, 792],
  A4: [595.28, 841.89],
};

const COVER_THEME_SPECS: Record<CvVisualTheme, CoverThemeSpec> = {
  classic_engineering: {
    nameSize: 20, uppercaseName: false, align: 'center', separator: ' \u00b7 ', headerBar: 'none',
    bodySize: 10.2, lineHeight: 14.5, primary: BLACK, muted: CHARCOAL, accent: BLACK, rule: BLACK, link: NAVY,
  },
  engineering_ats: {
    nameSize: 19, uppercaseName: false, align: 'center', separator: ' | ', headerBar: 'none',
    bodySize: 10.0, lineHeight: 14.0, primary: CHARCOAL, muted: SLATE_600, accent: CHARCOAL, rule: CHARCOAL, link: CHARCOAL,
  },
  harvard_finance: {
    nameSize: 16, uppercaseName: true, align: 'center', separator: ' | ', headerBar: 'none',
    bodySize: 10.5, lineHeight: 14.2, primary: PURE_BLACK, muted: CHARCOAL_40, accent: CHARCOAL_40, rule: CHARCOAL_40, link: CHARCOAL_40,
  },
  modern_minimal: {
    nameSize: 14, uppercaseName: false, align: 'center', separator: ' | ', headerBar: 'none',
    bodySize: 10.5, lineHeight: 15.2, primary: PURE_BLACK, muted: PURE_BLACK, accent: PURE_BLACK, rule: PURE_BLACK, link: PURE_BLACK,
  },
  executive_international: {
    nameSize: 21, uppercaseName: false, align: 'left', separator: ' \u00b7 ', headerBar: 'navy',
    bodySize: 10.3, lineHeight: 14.8, primary: SLATE_900, muted: SLATE_600, accent: NAVY, rule: NAVY, link: NAVY,
  },
};

function classifyContactToken(token: string): ContactSegment {
  const clean = token.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { text: clean, uri: `mailto:${clean}` };
  if (/^(https?:\/\/|linkedin\.com\/|github\.com\/)/i.test(clean)) {
    const uri = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    return { text: clean, uri };
  }
  return { text: clean };
}

function buildCoverContactSegments(input: CoverLetterPdfInput): ContactSegment[] {
  const seen = new Set<string>();
  const out: ContactSegment[] = [];
  const push = (text: string | undefined, uri?: string): void => {
    const clean = text?.trim();
    if (!clean || seen.has(clean.toLowerCase())) return;
    seen.add(clean.toLowerCase());
    out.push(uri ? { text: clean, uri } : { text: clean });
  };
  push(input.location);
  push(input.phone);
  if (input.email) push(input.email, `mailto:${input.email.trim()}`);
  if (input.linkedinUrl) push(input.linkedinUrl, input.linkedinUrl);
  if (input.githubUrl) push(input.githubUrl, input.githubUrl);
  if (input.portfolioUrl) push(input.portfolioUrl, input.portfolioUrl);
  for (const part of (input.contactLine ?? '').split(/\s*[|\u00b7]\s*/)) {
    if (!part.trim()) continue;
    const seg = classifyContactToken(part);
    push(seg.text, seg.uri);
  }
  return out;
}

function drawCoverHeader(cursor: PdfCursor, input: CoverLetterPdfInput, theme: CvVisualTheme, spec: CoverThemeSpec): void {
  const nameText = spec.uppercaseName ? input.candidateName.toUpperCase() : input.candidateName;
  const nameColor = theme === 'executive_international' ? spec.accent : spec.primary;
  drawTextLines(cursor, nameText, { font: cursor.fonts.bold, size: spec.nameSize, lineHeight: spec.nameSize + 4, color: nameColor, align: spec.align });
  if (input.headline && spec.headerBar !== 'none') {
    drawTextLines(cursor, input.headline, { font: cursor.fonts.italic, size: 9.8, lineHeight: 13, color: spec.muted, align: spec.align });
  }
  const segments = buildCoverContactSegments(input);
  if (segments.length > 0) {
    drawContactSegments(cursor, segments, {
      font: cursor.fonts.regular, size: 8.9, lineHeight: 12.2, align: spec.align,
      separator: spec.separator, textColor: spec.primary, linkColor: spec.link, sepColor: spec.muted,
    });
  }
  const ruleThickness = spec.headerBar === 'navy' ? 1.1 : 0.75;
  drawRule(cursor, cursor.marginX, cursor.width - cursor.marginX, 2, ruleThickness, spec.rule);
  cursor.y -= 16;
}

function formatDefaultDate(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
}

function drawRecipientMeta(cursor: PdfCursor, input: CoverLetterPdfInput, spec: CoverThemeSpec): void {
  const dateText = input.dateLabel?.trim() || formatDefaultDate();
  drawTextLines(cursor, dateText, { font: cursor.fonts.regular, size: spec.bodySize - 0.5, lineHeight: spec.lineHeight - 1, color: spec.muted });
  cursor.y -= 4;
  const recipient = input.roleTitle?.trim()
    ? `${input.company} \u2014 ${input.roleTitle.trim()} Hiring Team`
    : `${input.company} Hiring Team`;
  drawTextLines(cursor, recipient, { font: cursor.fonts.bold, size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
  if (input.subjectLine?.trim()) {
    cursor.y -= 3;
    drawRichTextLines(cursor, `**Re:** ${input.subjectLine.trim()}`, { size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
  }
  cursor.y -= 10;
}

function drawCoverBody(cursor: PdfCursor, body: string, spec: CoverThemeSpec): void {
  const blocks = body.trim().split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter(Boolean);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      ensureSpace(cursor, spec.lineHeight);
      drawRichTextLines(cursor, line, { size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
    }
    cursor.y -= Math.round(spec.lineHeight * 0.55);
  }
}

/** Renders a matched-typography Cover Letter PDF using embedded TTF fonts via pdf-lib + fontkit. */
export async function renderCoverLetterPdf(input: CoverLetterPdfInput): Promise<CoverLetterPdfResult> {
  const theme = resolveVisualTheme(input.theme);
  const spec = COVER_THEME_SPECS[theme];
  const paperSize = input.paperSize ?? 'letter';
  const [width, height] = PAPER_DIMENSIONS[paperSize];
  const { marginX, marginY } = getThemeMargins(theme);
  const pdf = await PDFDocument.create();
  const fonts = await resolveFonts(pdf, theme);
  const title = normalizePdfText(`${input.candidateName} - ${input.company} Cover Letter`, fonts.regular, fonts.hasCustomFont);
  pdf.setTitle(title || 'Cover Letter');
  const page = pdf.addPage([width, height]);
  const cursor: PdfCursor = { doc: pdf, page, y: height - marginY, width, height, marginX, marginY, fonts };
  drawCoverHeader(cursor, input, theme, spec);
  drawRecipientMeta(cursor, input, spec);
  drawCoverBody(cursor, input.body, spec);
  const buffer = await pdf.save();
  return { buffer, pageCount: pdf.getPageCount(), renderer: 'pdf-lib-fontkit' };
}

export async function generateCoverLetterPdfBuffer(input: CoverLetterPdfInput): Promise<Uint8Array> {
  return (await renderCoverLetterPdf(input)).buffer;
}
