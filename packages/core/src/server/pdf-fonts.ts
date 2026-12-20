import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts, type PDFFont } from 'pdf-lib';
import type { CvVisualTheme } from '../types/studio-v3';

export interface PdfFontSet {
  readonly regular: PDFFont; readonly bold: PDFFont; readonly italic: PDFFont; readonly boldItalic: PDFFont;
  readonly hasCustomFont: boolean; readonly familyName: string;
}

interface FontTupleFiles {
  readonly familyName: string;
  readonly files: readonly [string, string, string, string];
}

const FONT_BUFFER_CACHE = new Map<string, Uint8Array>();

const GARAMOND_TUPLE: FontTupleFiles = {
  familyName: 'EBGaramond',
  files: ['EBGaramond-Regular.ttf', 'EBGaramond-Bold.ttf', 'EBGaramond-Italic.ttf', 'EBGaramond-BoldItalic.ttf'],
};
const LIBERATION_TUPLE: FontTupleFiles = {
  familyName: 'LiberationSerif',
  files: ['LiberationSerif-Regular.ttf', 'LiberationSerif-Bold.ttf', 'LiberationSerif-Italic.ttf', 'LiberationSerif-BoldItalic.ttf'],
};
const NOTO_TUPLE: FontTupleFiles = {
  familyName: 'NotoSans',
  files: ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf', 'NotoSans-Italic.ttf', 'NotoSans-BoldItalic.ttf'],
};

const THEME_FONT_FILES: Record<CvVisualTheme, FontTupleFiles> = {
  harvard_finance: GARAMOND_TUPLE,
  modern_minimal: LIBERATION_TUPLE,
  classic_engineering: LIBERATION_TUPLE,
  engineering_ats: LIBERATION_TUPLE,
  executive_international: NOTO_TUPLE,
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
