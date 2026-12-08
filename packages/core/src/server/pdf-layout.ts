import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { CvVisualTheme } from '../types/studio-v3';

export interface PdfFontSet {
  readonly regular: PDFFont;
  readonly bold: PDFFont;
  readonly italic: PDFFont;
  readonly boldItalic: PDFFont;
}

export interface PdfCursor {
  readonly doc: PDFDocument;
  page: PDFPage;
  y: number;
  readonly width: number;
  readonly height: number;
  readonly marginX: number;
  readonly marginY: number;
  readonly fonts: PdfFontSet;
}

export interface DrawTextOptions {
  readonly font: PDFFont;
  readonly size: number;
  readonly lineHeight: number;
  readonly indent?: number;
  readonly color?: RGB;
  readonly maxWidth?: number;
  readonly align?: 'left' | 'center';
}

export interface ContactSegment {
  readonly text: string;
  readonly uri?: string;
}

export interface ContactBarOptions {
  readonly font: PDFFont;
  readonly size: number;
  readonly lineHeight: number;
  readonly align: 'left' | 'center';
  readonly separator: string;
  readonly textColor: RGB;
  readonly linkColor: RGB;
  readonly sepColor: RGB;
  readonly maxWidth?: number;
}

const DEFAULT_INK = rgb(0.08, 0.1, 0.14);

/** Preserves legal WinAnsi glyphs (bullet, en/em dash, middle dot, quotes) while stripping unsupported scripts. */
export function sanitizeWinAnsi(input: string): string {
  const transliterated = input
    .replace(/\u20b9/g, 'INR ').replace(/\u2192/g, '->').replace(/\u2190/g, '<-').replace(/\u21d2/g, '=>')
    .replace(/[\u2713\u2714]/g, '*').replace(/[\u25aa\u25b8\u2023]/g, '\u2022').replace(/\u2212/g, '-')
    .replace(/[\u00a0\r\n\t]+/g, ' ');
  return transliterated
    .replace(/[^\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]|\xad/g, '')
    .replace(/ {2,}/g, ' ').trim();
}

export async function resolveFonts(doc: PDFDocument, theme: CvVisualTheme): Promise<PdfFontSet> {
  const isSans = theme === 'modern_minimal' || theme === 'executive_international';
  const [regular, bold, italic, boldItalic] = await Promise.all([
    doc.embedFont(isSans ? StandardFonts.Helvetica : StandardFonts.TimesRoman),
    doc.embedFont(isSans ? StandardFonts.HelveticaBold : StandardFonts.TimesRomanBold),
    doc.embedFont(isSans ? StandardFonts.HelveticaOblique : StandardFonts.TimesRomanItalic),
    doc.embedFont(isSans ? StandardFonts.HelveticaBoldOblique : StandardFonts.TimesRomanBoldItalic),
  ]);
  return { regular, bold, italic, boldItalic };
}

export function ensureSpace(cursor: PdfCursor, needed: number): void {
  if (cursor.y - needed >= cursor.marginY) return;
  cursor.page = cursor.doc.addPage([cursor.width, cursor.height]);
  cursor.y = cursor.height - cursor.marginY;
}

function splitLongWord(word: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const parts: string[] = [];
  let chunk = '';
  for (const ch of word) {
    const next = chunk + ch;
    if (chunk && font.widthOfTextAtSize(next, size) > maxWidth) { parts.push(chunk); chunk = ch; }
    else chunk = next;
  }
  if (chunk) parts.push(chunk);
  return parts;
}

export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of clean.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) { current = candidate; continue; }
    if (current) lines.push(current);
    if (font.widthOfTextAtSize(word, size) <= maxWidth) { current = word; }
    else { const broken = splitLongWord(word, font, size, maxWidth); current = broken.pop() ?? ''; lines.push(...broken); }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawTextLines(cursor: PdfCursor, text: string, opts: DrawTextOptions): void {
  const indent = opts.indent ?? 0;
  const limit = opts.maxWidth ?? cursor.width - cursor.marginX * 2 - indent;
  for (const line of wrapText(text, opts.font, opts.size, limit)) {
    ensureSpace(cursor, opts.lineHeight);
    const lineWidth = opts.font.widthOfTextAtSize(line, opts.size);
    const x = opts.align === 'center' ? (cursor.width - lineWidth) / 2 : cursor.marginX + indent;
    cursor.page.drawText(line, { x, y: cursor.y, size: opts.size, font: opts.font, color: opts.color ?? DEFAULT_INK });
    cursor.y -= opts.lineHeight;
  }
}

export function drawHangingBullet(
  cursor: PdfCursor,
  text: string,
  opts: { readonly font: PDFFont; readonly size: number; readonly lineHeight: number; readonly color?: RGB },
): void {
  const clean = sanitizeWinAnsi(text).replace(/^(?:\u2022|-)\s*/, '');
  if (!clean) return;
  const lines = wrapText(clean, opts.font, opts.size, cursor.width - cursor.marginX * 2 - 18);
  const color = opts.color ?? DEFAULT_INK;
  lines.forEach((line, idx) => {
    ensureSpace(cursor, opts.lineHeight);
    if (idx === 0) cursor.page.drawText('\u2022', { x: cursor.marginX + 8, y: cursor.y, size: opts.size, font: opts.font, color });
    cursor.page.drawText(line, { x: cursor.marginX + 18, y: cursor.y, size: opts.size, font: opts.font, color });
    cursor.y -= opts.lineHeight;
  });
}

export function drawFlushedRow(
  cursor: PdfCursor,
  left: { readonly text: string; readonly font: PDFFont; readonly size: number; readonly color: RGB },
  right: { readonly text: string; readonly font: PDFFont; readonly size: number; readonly color: RGB },
  lineHeight: number,
): void {
  const rightClean = sanitizeWinAnsi(right.text);
  const rightWidth = rightClean ? right.font.widthOfTextAtSize(rightClean, right.size) : 0;
  const maxLeftWidth = Math.max(80, cursor.width - cursor.marginX * 2 - (rightWidth > 0 ? rightWidth + 12 : 0));
  ensureSpace(cursor, lineHeight);
  const firstPage = cursor.page;
  const firstY = cursor.y;
  drawTextLines(cursor, left.text, { font: left.font, size: left.size, lineHeight, color: left.color, maxWidth: maxLeftWidth });
  if (rightClean) firstPage.drawText(rightClean, { x: cursor.width - cursor.marginX - rightWidth, y: firstY, size: right.size, font: right.font, color: right.color });
}

function normalizeUri(raw: string): string {
  const trimmed = raw.trim();
  if (/^(mailto:|https?:\/\/)/i.test(trimmed)) return trimmed;
  return trimmed.includes('@') && !trimmed.includes('/') ? `mailto:${trimmed}` : `https://${trimmed}`;
}

export function addUriAnnotation(
  doc: PDFDocument,
  page: PDFPage,
  rect: readonly [number, number, number, number],
  uri: string,
): void {
  const annot = doc.context.obj({
    Type: PDFName.of('Annot'), Subtype: PDFName.of('Link'), Rect: [...rect], Border: [0, 0, 0],
    A: { Type: PDFName.of('Action'), S: PDFName.of('URI'), URI: PDFString.of(normalizeUri(uri)) },
  });
  page.node.addAnnot(doc.context.register(annot));
}

function groupSegmentsIntoLines(
  segments: readonly ContactSegment[], font: PDFFont, size: number, separator: string, maxWidth: number,
): ContactSegment[][] {
  const sepW = font.widthOfTextAtSize(separator, size);
  const lines: ContactSegment[][] = [];
  let line: ContactSegment[] = [];
  let width = 0;
  for (const raw of segments) {
    const text = sanitizeWinAnsi(raw.text);
    if (!text) continue;
    const item: ContactSegment = raw.uri ? { text, uri: raw.uri } : { text };
    const itemW = font.widthOfTextAtSize(text, size);
    const added = line.length > 0 ? sepW + itemW : itemW;
    if (line.length > 0 && width + added > maxWidth) { lines.push(line); line = [item]; width = itemW; }
    else { line.push(item); width += added; }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

export function drawContactSegments(cursor: PdfCursor, segments: readonly ContactSegment[], opts: ContactBarOptions): void {
  const maxW = opts.maxWidth ?? cursor.width - cursor.marginX * 2;
  const sepW = opts.font.widthOfTextAtSize(opts.separator, opts.size);
  for (const line of groupSegmentsIntoLines(segments, opts.font, opts.size, opts.separator, maxW)) {
    ensureSpace(cursor, opts.lineHeight);
    const totalW = line.reduce((acc, s, i) => acc + opts.font.widthOfTextAtSize(s.text, opts.size) + (i > 0 ? sepW : 0), 0);
    let x = opts.align === 'center' ? (cursor.width - totalW) / 2 : cursor.marginX;
    line.forEach((seg, idx) => {
      if (idx > 0) { cursor.page.drawText(opts.separator, { x, y: cursor.y, size: opts.size, font: opts.font, color: opts.sepColor }); x += sepW; }
      const segW = opts.font.widthOfTextAtSize(seg.text, opts.size);
      cursor.page.drawText(seg.text, { x, y: cursor.y, size: opts.size, font: opts.font, color: seg.uri ? opts.linkColor : opts.textColor });
      if (seg.uri) addUriAnnotation(cursor.doc, cursor.page, [x, cursor.y - 2, x + segW, cursor.y + opts.size], seg.uri);
      x += segW;
    });
    cursor.y -= opts.lineHeight;
  }
}

export function drawRule(cursor: PdfCursor, startX: number, endX: number, yOffset: number, thickness: number, color: RGB): void {
  cursor.page.drawLine({ start: { x: startX, y: cursor.y + yOffset }, end: { x: endX, y: cursor.y + yOffset }, thickness, color });
}
