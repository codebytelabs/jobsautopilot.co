import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { DocxEntry, DocxResumePayload, DocxSection } from '../docx/generator';
import type { CvVisualTheme } from '../types/studio-v3';

export type TailoredDocxPayload = DocxResumePayload;
export interface PdfExportOptions {
  readonly paperSize: 'letter' | 'A4';
  readonly theme: CvVisualTheme;
}

interface PdfCursor {
  readonly doc: PDFDocument;
  page: PDFPage;
  y: number;
  readonly width: number;
  readonly height: number;
  readonly regular: PDFFont;
  readonly bold: PDFFont;
}

interface DrawTextOptions {
  readonly font: PDFFont;
  readonly size: number;
  readonly lineHeight: number;
  readonly indent?: number;
  readonly color?: RGB;
  readonly maxWidth?: number;
}

const PAPER_DIMENSIONS: Record<'letter' | 'A4', readonly [number, number]> = {
  letter: [612, 792],
  A4: [595.28, 841.89],
};
const MARGIN_X = 48;
const MARGIN_Y = 48;
const SANDBOX_TIMEOUT_MS = 3500;
const INK_PRIMARY = rgb(0.08, 0.1, 0.14);
const INK_MUTED = rgb(0.32, 0.36, 0.42);
const RULE_COLOR = rgb(0.82, 0.85, 0.89);

function sanitizeWinAnsi(input: string): string {
  const normalized = input
    .replace(/\u2022/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/\u00b7/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[\u00a0\r\n\t]+/g, ' ');
  return normalized.replace(/[^\x20-\x7e\xa0-\xff]|\xad/g, '').replace(/ {2,}/g, ' ').trim();
}

async function trySandboxRender(
  payload: DocxResumePayload,
  options: PdfExportOptions,
): Promise<Uint8Array | null> {
  const url = typeof process !== 'undefined' ? process.env?.RENDERCV_SANDBOX_URL : undefined;
  if (!url) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SANDBOX_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, options }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const isPdf = bytes.length > 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44;
    return isPdf && bytes[3] === 0x46 && bytes[4] === 0x2d ? bytes : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveFonts(
  doc: PDFDocument,
  theme: CvVisualTheme,
): Promise<{ readonly regular: PDFFont; readonly bold: PDFFont }> {
  const isSans = theme === 'modern_minimal';
  const regular = await doc.embedFont(isSans ? StandardFonts.Helvetica : StandardFonts.TimesRoman);
  const bold = await doc.embedFont(isSans ? StandardFonts.HelveticaBold : StandardFonts.TimesRomanBold);
  return { regular, bold };
}

function ensureSpace(cursor: PdfCursor, needed: number): void {
  if (cursor.y - needed >= MARGIN_Y) return;
  cursor.page = cursor.doc.addPage([cursor.width, cursor.height]);
  cursor.y = cursor.height - MARGIN_Y;
}

function splitLongWord(word: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const parts: string[] = [];
  let chunk = '';
  for (const ch of word) {
    const next = chunk + ch;
    if (chunk && font.widthOfTextAtSize(next, size) > maxWidth) {
      parts.push(chunk);
      chunk = ch;
    } else {
      chunk = next;
    }
  }
  if (chunk) parts.push(chunk);
  return parts;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of clean.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (font.widthOfTextAtSize(word, size) <= maxWidth) {
      current = word;
    } else {
      const broken = splitLongWord(word, font, size, maxWidth);
      current = broken.pop() ?? '';
      lines.push(...broken);
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawTextLines(cursor: PdfCursor, text: string, opts: DrawTextOptions): void {
  const indent = opts.indent ?? 0;
  const limit = opts.maxWidth ?? cursor.width - MARGIN_X * 2 - indent;
  for (const line of wrapText(text, opts.font, opts.size, limit)) {
    ensureSpace(cursor, opts.lineHeight);
    cursor.page.drawText(line, {
      x: MARGIN_X + indent,
      y: cursor.y,
      size: opts.size,
      font: opts.font,
      color: opts.color ?? INK_PRIMARY,
    });
    cursor.y -= opts.lineHeight;
  }
}

function drawRule(cursor: PdfCursor, offsetY: number): void {
  cursor.page.drawLine({
    start: { x: MARGIN_X, y: cursor.y + offsetY },
    end: { x: cursor.width - MARGIN_X, y: cursor.y + offsetY },
    thickness: 0.6,
    color: RULE_COLOR,
  });
}

function drawHeader(cursor: PdfCursor, payload: DocxResumePayload): void {
  drawTextLines(cursor, payload.contact.full_name, { font: cursor.bold, size: 17, lineHeight: 21 });
  const contact = [payload.contact.email, payload.contact.phone, payload.contact.location].filter(Boolean).join(' | ');
  drawTextLines(cursor, contact, { font: cursor.regular, size: 9.5, lineHeight: 14, color: INK_MUTED });
  drawRule(cursor, 2);
  cursor.y -= 8;
}

function drawEntry(cursor: PdfCursor, entry: DocxEntry): void {
  ensureSpace(cursor, 24);
  const meta = entry.meta ? sanitizeWinAnsi(entry.meta) : '';
  const metaWidth = meta ? cursor.regular.widthOfTextAtSize(meta, 9.5) : 0;
  const titleWidth = Math.max(80, cursor.width - MARGIN_X * 2 - (metaWidth > 0 ? metaWidth + 12 : 0));
  const titlePage = cursor.page;
  const titleY = cursor.y;
  drawTextLines(cursor, entry.title, { font: cursor.bold, size: 10.5, lineHeight: 14, maxWidth: titleWidth });
  if (meta) {
    titlePage.drawText(meta, { x: cursor.width - MARGIN_X - metaWidth, y: titleY, size: 9.5, font: cursor.regular, color: INK_MUTED });
  }
  if (entry.subtitle) {
    drawTextLines(cursor, entry.subtitle, { font: cursor.regular, size: 9.5, lineHeight: 13, color: INK_MUTED });
  }
  for (const p of entry.paragraphs) drawTextLines(cursor, p, { font: cursor.regular, size: 9.8, lineHeight: 13.5 });
  for (const b of entry.bullets) drawTextLines(cursor, `- ${b}`, { font: cursor.regular, size: 9.8, lineHeight: 13.5, indent: 10 });
  cursor.y -= 4;
}

function drawSection(cursor: PdfCursor, section: DocxSection): void {
  cursor.y -= 6;
  ensureSpace(cursor, 28);
  drawTextLines(cursor, section.heading.toUpperCase(), { font: cursor.bold, size: 11, lineHeight: 15 });
  drawRule(cursor, 4);
  cursor.y -= 5;
  for (const p of section.paragraphs) drawTextLines(cursor, p, { font: cursor.regular, size: 9.8, lineHeight: 13.5 });
  for (const entry of section.entries) drawEntry(cursor, entry);
}

export async function generatePdfBuffer(
  payload: DocxResumePayload,
  options: PdfExportOptions = { paperSize: 'A4', theme: 'classic_engineering' },
): Promise<Uint8Array> {
  const sandboxBytes = await trySandboxRender(payload, options);
  if (sandboxBytes) return sandboxBytes;
  const [width, height] = PAPER_DIMENSIONS[options.paperSize];
  const doc = await PDFDocument.create();
  doc.setTitle(sanitizeWinAnsi(payload.contact.full_name) || 'Resume');
  const { regular, bold } = await resolveFonts(doc, options.theme);
  const page = doc.addPage([width, height]);
  const cursor: PdfCursor = { doc, page, y: height - MARGIN_Y, width, height, regular, bold };
  drawHeader(cursor, payload);
  for (const section of payload.sections) drawSection(cursor, section);
  return doc.save();
}
