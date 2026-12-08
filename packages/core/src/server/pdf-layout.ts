import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { CvVisualTheme } from '../types/studio-v3';

export interface PdfFontSet {
  readonly regular: PDFFont; readonly bold: PDFFont; readonly italic: PDFFont; readonly boldItalic: PDFFont;
  readonly hasCustomFont: boolean; readonly familyName: string;
}

export interface PdfCursor {
  readonly doc: PDFDocument; page: PDFPage; y: number; readonly width: number; readonly height: number;
  readonly marginX: number; readonly marginY: number; readonly fonts: PdfFontSet;
}

export interface DrawTextOptions {
  readonly font: PDFFont; readonly size: number; readonly lineHeight: number;
  readonly indent?: number; readonly color?: RGB; readonly maxWidth?: number; readonly align?: 'left' | 'center';
}

export interface RichSpan { readonly text: string; readonly bold: boolean; }
export interface ContactSegment { readonly text: string; readonly uri?: string; }
export interface ContactBarOptions {
  readonly font: PDFFont; readonly size: number; readonly lineHeight: number; readonly align: 'left' | 'center';
  readonly separator: string; readonly textColor: RGB; readonly linkColor: RGB; readonly sepColor: RGB; readonly maxWidth?: number;
}

interface FontTupleFiles { readonly familyName: string; readonly files: readonly [string, string, string, string]; }

const DEFAULT_INK = rgb(0.08, 0.1, 0.14);
const FONT_BUFFER_CACHE = new Map<string, Uint8Array>();

const GARAMOND_TUPLE: FontTupleFiles = { familyName: 'EBGaramond', files: ['EBGaramond-Regular.ttf', 'EBGaramond-Bold.ttf', 'EBGaramond-Italic.ttf', 'EBGaramond-BoldItalic.ttf'] };
const LIBERATION_TUPLE: FontTupleFiles = { familyName: 'LiberationSerif', files: ['LiberationSerif-Regular.ttf', 'LiberationSerif-Bold.ttf', 'LiberationSerif-Italic.ttf', 'LiberationSerif-BoldItalic.ttf'] };
const NOTO_TUPLE: FontTupleFiles = { familyName: 'NotoSans', files: ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf', 'NotoSans-Italic.ttf', 'NotoSans-BoldItalic.ttf'] };

const THEME_FONT_FILES: Record<CvVisualTheme, FontTupleFiles> = {
  harvard_finance: GARAMOND_TUPLE, modern_minimal: LIBERATION_TUPLE,
  classic_engineering: LIBERATION_TUPLE, engineering_ats: LIBERATION_TUPLE, executive_international: NOTO_TUPLE,
};

function findFontsDir(): string | null {
  for (const start of [dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    let dir = start;
    for (let depth = 0; depth < 12; depth += 1) {
      for (const rel of ['assets/fonts', 'packages/core/assets/fonts']) {
        const candidate = join(dir, rel);
        if (existsSync(join(candidate, 'EBGaramond-Regular.ttf'))) return candidate;
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

function loadFontBytes(fileName: string): Uint8Array | null {
  const cached = FONT_BUFFER_CACHE.get(fileName);
  if (cached) return cached;
  const dir = findFontsDir();
  const fullPath = dir ? join(dir, fileName) : '';
  if (!fullPath || !existsSync(fullPath)) return null;
  const bytes = new Uint8Array(readFileSync(fullPath));
  FONT_BUFFER_CACHE.set(fileName, bytes);
  return bytes;
}

function stripAsciiControl(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 160 || code === 9 || code === 10 || code === 13) out += ' ';
    else if (code >= 32 && code !== 127 && code !== 173) out += input[i];
  }
  return out.replace(/ {2,}/g, ' ').trim();
}

/** Preserves legal WinAnsi glyphs (bullet, en/em dash, middle dot, quotes) while stripping unsupported scripts. */
export function sanitizeWinAnsi(input: string): string {
  const transliterated = input
    .replace(/\u20b9/g, 'INR ').replace(/\u2192/g, '->').replace(/\u2190/g, '<-').replace(/\u21d2/g, '=>')
    .replace(/[\u2713\u2714]/g, '*').replace(/[\u25aa\u25b8\u2023\u25cf]/g, '\u2022').replace(/\u2212/g, '-')
    .replace(/[\u00a0\r\n\t]+/g, ' ');
  return transliterated
    .replace(/[^\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]|\xad/g, '')
    .replace(/ {2,}/g, ' ').trim();
}

/** Preserves full Unicode (em-dash, en-dash, bullets, accents) for embedded TTF fonts while stripping unsafe glyphs. */
export function normalizePdfText(input: string, font?: PDFFont, hasCustomFont = true): string {
  if (!hasCustomFont) return sanitizeWinAnsi(input);
  const cleaned = stripAsciiControl(input);
  if (!cleaned || !font) return cleaned;
  try { font.widthOfTextAtSize(cleaned, 10); return cleaned; } catch { /* filter char-by-char */ }
  let safe = '';
  for (const ch of cleaned) {
    try { font.widthOfTextAtSize(ch, 10); safe += ch; } catch { /* drop unsupported glyph */ }
  }
  return safe.replace(/ {2,}/g, ' ').trim();
}

export async function resolveFonts(doc: PDFDocument, theme: CvVisualTheme): Promise<PdfFontSet> {
  const tuple = THEME_FONT_FILES[theme];
  const buffers = tuple.files.map(loadFontBytes);
  if (buffers.every((b): b is Uint8Array => Boolean(b))) {
    try {
      doc.registerFontkit(fontkit);
      const [regular, bold, italic, boldItalic] = await Promise.all(buffers.map((b) => doc.embedFont(b, { subset: true })));
      return { regular: regular!, bold: bold!, italic: italic!, boldItalic: boldItalic!, hasCustomFont: true, familyName: tuple.familyName };
    } catch { /* fall back to StandardFonts */ }
  }
  const isSans = theme === 'executive_international';
  const [regular, bold, italic, boldItalic] = await Promise.all([
    doc.embedFont(isSans ? StandardFonts.Helvetica : StandardFonts.TimesRoman),
    doc.embedFont(isSans ? StandardFonts.HelveticaBold : StandardFonts.TimesRomanBold),
    doc.embedFont(isSans ? StandardFonts.HelveticaOblique : StandardFonts.TimesRomanItalic),
    doc.embedFont(isSans ? StandardFonts.HelveticaBoldOblique : StandardFonts.TimesRomanBoldItalic),
  ]);
  return { regular, bold, italic, boldItalic, hasCustomFont: false, familyName: isSans ? 'Helvetica' : 'TimesRoman' };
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

export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number, hasCustomFont = true): string[] {
  const clean = normalizePdfText(text, font, hasCustomFont);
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

/** Splits inline `**bold**` markers into typed spans while leaving plain text untouched. */
export function parseInlineBoldSpans(input: string): RichSpan[] {
  const spans: RichSpan[] = [];
  let idx = 0;
  const boldRe = /\*\*([^*]+)\*\*/g;
  for (let m = boldRe.exec(input); m !== null; m = boldRe.exec(input)) {
    if (m.index > idx) spans.push({ text: input.slice(idx, m.index), bold: false });
    if (m[1]) spans.push({ text: m[1], bold: true });
    idx = m.index + m[0].length;
  }
  if (idx < input.length) spans.push({ text: input.slice(idx), bold: false });
  return spans.length > 0 ? spans : [{ text: input, bold: false }];
}

function mergeAdjacentSpans(tokens: readonly RichSpan[]): RichSpan[] {
  const merged: RichSpan[] = [];
  for (const tok of tokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.bold === tok.bold) merged[merged.length - 1] = { text: prev.text + tok.text, bold: prev.bold };
    else merged.push({ text: tok.text, bold: tok.bold });
  }
  return merged;
}

function wrapRichSpans(text: string, fonts: PdfFontSet, size: number, maxWidth: number): RichSpan[][] {
  const words: RichSpan[] = [];
  for (const span of parseInlineBoldSpans(text)) {
    const clean = normalizePdfText(span.text, span.bold ? fonts.bold : fonts.regular, fonts.hasCustomFont);
    for (const token of clean.split(' ')) if (token) words.push({ text: token, bold: span.bold });
  }
  const lines: RichSpan[][] = [];
  let [lineTokens, lineW]: [RichSpan[], number] = [[], 0];
  for (const tok of words) {
    const font = tok.bold ? fonts.bold : fonts.regular;
    const prefix = lineTokens.length > 0 ? ' ' : '';
    const tokenW = font.widthOfTextAtSize(`${prefix}${tok.text}`, size);
    if (lineTokens.length > 0 && lineW + tokenW > maxWidth) {
      lines.push(mergeAdjacentSpans(lineTokens)); lineTokens = [tok]; lineW = font.widthOfTextAtSize(tok.text, size);
    } else { lineTokens.push({ text: `${prefix}${tok.text}`, bold: tok.bold }); lineW += tokenW; }
  }
  if (lineTokens.length > 0) lines.push(mergeAdjacentSpans(lineTokens));
  return lines;
}

export function drawRichTextLines(
  cursor: PdfCursor, text: string, opts: { readonly size: number; readonly lineHeight: number; readonly indent?: number; readonly color?: RGB; readonly maxWidth?: number },
): void {
  const limit = opts.maxWidth ?? cursor.width - cursor.marginX * 2 - (opts.indent ?? 0);
  const color = opts.color ?? DEFAULT_INK;
  for (const lineSpans of wrapRichSpans(text, cursor.fonts, opts.size, limit)) {
    ensureSpace(cursor, opts.lineHeight);
    let x = cursor.marginX + (opts.indent ?? 0);
    for (const span of lineSpans) {
      const font = span.bold ? cursor.fonts.bold : cursor.fonts.regular;
      cursor.page.drawText(span.text, { x, y: cursor.y, size: opts.size, font, color });
      x += font.widthOfTextAtSize(span.text, opts.size);
    }
    cursor.y -= opts.lineHeight;
  }
}

export function drawTextLines(cursor: PdfCursor, text: string, opts: DrawTextOptions): void {
  const indent = opts.indent ?? 0;
  const limit = opts.maxWidth ?? cursor.width - cursor.marginX * 2 - indent;
  for (const line of wrapText(text, opts.font, opts.size, limit, cursor.fonts.hasCustomFont)) {
    ensureSpace(cursor, opts.lineHeight);
    const x = opts.align === 'center' ? (cursor.width - opts.font.widthOfTextAtSize(line, opts.size)) / 2 : cursor.marginX + indent;
    cursor.page.drawText(line, { x, y: cursor.y, size: opts.size, font: opts.font, color: opts.color ?? DEFAULT_INK });
    cursor.y -= opts.lineHeight;
  }
}

export function drawHangingBullet(
  cursor: PdfCursor, text: string,
  opts: { readonly font: PDFFont; readonly size: number; readonly lineHeight: number; readonly color?: RGB; readonly bulletGlyph?: string; readonly bulletIndent?: number },
): void {
  const clean = text.trim().replace(/^(?:\u2022|\u25cf|-|\*)\s*/, '');
  if (!clean) return;
  const bulletX = cursor.marginX + (opts.bulletIndent ?? 8);
  const textX = bulletX + 10;
  const glyph = cursor.fonts.hasCustomFont ? (opts.bulletGlyph ?? '\u2022') : '\u2022';
  const color = opts.color ?? DEFAULT_INK;
  wrapRichSpans(clean, cursor.fonts, opts.size, cursor.width - textX - cursor.marginX).forEach((lineSpans, idx) => {
    ensureSpace(cursor, opts.lineHeight);
    if (idx === 0) cursor.page.drawText(glyph, { x: bulletX, y: cursor.y, size: opts.size, font: opts.font, color });
    let x = textX;
    for (const span of lineSpans) {
      const spanFont = span.bold ? cursor.fonts.bold : opts.font;
      cursor.page.drawText(span.text, { x, y: cursor.y, size: opts.size, font: spanFont, color });
      x += spanFont.widthOfTextAtSize(span.text, opts.size);
    }
    cursor.y -= opts.lineHeight;
  });
}

export function drawFlushedRow(
  cursor: PdfCursor,
  left: { readonly text: string; readonly font: PDFFont; readonly size: number; readonly color: RGB },
  right: { readonly text: string; readonly font: PDFFont; readonly size: number; readonly color: RGB },
  lineHeight: number,
): void {
  const rightClean = normalizePdfText(right.text, right.font, cursor.fonts.hasCustomFont);
  const rightWidth = rightClean ? right.font.widthOfTextAtSize(rightClean, right.size) : 0;
  const maxLeftWidth = Math.max(80, cursor.width - cursor.marginX * 2 - (rightWidth > 0 ? rightWidth + 12 : 0));
  ensureSpace(cursor, lineHeight);
  const [firstPage, firstY] = [cursor.page, cursor.y];
  drawTextLines(cursor, left.text, { font: left.font, size: left.size, lineHeight, color: left.color, maxWidth: maxLeftWidth });
  if (rightClean) firstPage.drawText(rightClean, { x: cursor.width - cursor.marginX - rightWidth, y: firstY, size: right.size, font: right.font, color: right.color });
}

function normalizeUri(raw: string): string {
  const trimmed = raw.trim();
  if (/^(mailto:|https?:\/\/)/i.test(trimmed)) return trimmed;
  return trimmed.includes('@') && !trimmed.includes('/') ? `mailto:${trimmed}` : `https://${trimmed}`;
}

export function addUriAnnotation(doc: PDFDocument, page: PDFPage, rect: readonly [number, number, number, number], uri: string): void {
  const annot = doc.context.obj({
    Type: PDFName.of('Annot'), Subtype: PDFName.of('Link'), Rect: [...rect], Border: [0, 0, 0],
    A: { Type: PDFName.of('Action'), S: PDFName.of('URI'), URI: PDFString.of(normalizeUri(uri)) },
  });
  page.node.addAnnot(doc.context.register(annot));
}

function groupSegmentsIntoLines(
  segments: readonly ContactSegment[], font: PDFFont, size: number, separator: string, maxWidth: number, hasCustomFont: boolean,
): ContactSegment[][] {
  const sepW = font.widthOfTextAtSize(separator, size);
  const lines: ContactSegment[][] = [];
  let [line, width]: [ContactSegment[], number] = [[], 0];
  for (const raw of segments) {
    const text = normalizePdfText(raw.text, font, hasCustomFont);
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
  for (const line of groupSegmentsIntoLines(segments, opts.font, opts.size, opts.separator, maxW, cursor.fonts.hasCustomFont)) {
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
