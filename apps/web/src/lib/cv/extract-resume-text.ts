import mammoth from 'mammoth';
import { inflateRawSync } from 'node:zlib';
import { extractText } from 'unpdf';

export type ExtractOutcome =
  | { ok: true; text: string; parser: string }
  | { ok: false; code: 'UNSUPPORTED_FORMAT' | 'LEGACY_DOC' | 'EMPTY_TEXT' | 'PARSE_FAILED'; message: string; status: number };

const ENTITY_MAP: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (m, k: string) => ENTITY_MAP[k] ?? m);
}

export function xmlToReadableText(xml: string): string {
  const withoutNoise = xml
    .replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/gi, '')
    .replace(/<w:(?:instrText|delText)\b[^>]*>[\s\S]*?<\/w:(?:instrText|delText)>/gi, '')
    .replace(/<\/(?:w:p|w:tr|p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<(?:w:br|w:cr|br)\b[^>]*\/?>/gi, '\n')
    .replace(/<(?:w:tab)\b[^>]*\/?>|<\/(?:w:tc|td|th)>/gi, ' ');
  return decodeXmlEntities(withoutNoise.replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function findEocdOffset(buf: Buffer): number {
  const floor = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= floor; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  return -1;
}

function readZipEntryData(buf: Buffer, localOffset: number, compSize: number, method: number): Buffer | null {
  try {
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) return null;
    const nameLen = buf.readUInt16LE(localOffset + 26);
    const extraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + nameLen + extraLen;
    if (dataStart + compSize > buf.length) return null;
    const slice = buf.subarray(dataStart, dataStart + compSize);
    if (method === 0) return slice;
    return method === 8 ? inflateRawSync(slice) : null;
  } catch {
    return null;
  }
}

function shouldReadWordXml(name: string): boolean {
  return /^word\/(?:document\d*|header\d*|footer\d*|footnotes\d*)\.xml$/i.test(name);
}

function orderWordXmlPaths(entries: Map<string, string>): string[] {
  const keys = [...entries.keys()];
  const rank = (k: string): number => (k.includes('header') ? 0 : k.includes('document') ? 1 : 2);
  return keys.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export function extractDocxXmlText(buf: Buffer): string {
  const eocd = findEocdOffset(buf);
  if (eocd < 0) return '';
  let offset = buf.readUInt32LE(eocd + 16);
  const xmlParts = new Map<string, string>();
  while (offset + 46 <= buf.length && buf.readUInt32LE(offset) === 0x02014b50) {
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localOffset = buf.readUInt32LE(offset + 42);
    const name = buf.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    if (shouldReadWordXml(name)) {
      const data = readZipEntryData(buf, localOffset, compSize, method);
      if (data) xmlParts.set(name, xmlToReadableText(data.toString('utf8')));
    }
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return orderWordXmlPaths(xmlParts).map((k) => xmlParts.get(k) ?? '').filter(Boolean).join('\n\n');
}

function extractRtfText(raw: string): string {
  return raw
    .replace(/\{\\\*\\[^}]+\}/g, ' ')
    .replace(/\\(?:par|line|tab)\b/g, '\n')
    .replace(/\\'([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = Buffer.from(bytes.subarray(0, Math.min(bytes.length, 64))).toString('latin1');
  return head.includes('%PDF-');
}

function isZipHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);
}

function isOle2BinaryHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
}

async function extractDocxFromZip(buf: Buffer): Promise<ExtractOutcome> {
  let mammothText = '';
  try {
    const out = await mammoth.extractRawText({ buffer: buf });
    mammothText = out.value?.trim() ?? '';
  } catch {
    mammothText = '';
  }
  let xmlText = '';
  try {
    xmlText = extractDocxXmlText(buf).trim();
  } catch {
    xmlText = '';
  }
  const useMammoth = mammothText.length >= 80 && mammothText.length >= xmlText.length * 0.7;
  const text = useMammoth ? mammothText : xmlText || mammothText;
  if (text.length < 20) {
    return { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'No selectable text found in that DOCX (check it is not only a pasted image).' };
  }
  return { ok: true, text, parser: useMammoth ? 'mammoth' : 'docx_xml' };
}

export async function extractResumeFromBytes(bytes: Uint8Array, name: string): Promise<ExtractOutcome> {
  const lower = name.toLowerCase();
  if (hasPdfHeader(bytes)) {
    const out = await extractText(bytes, { mergePages: true });
    const text = (typeof out.text === 'string' ? out.text : '').trim();
    if (text.length < 20) return { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'No selectable text in PDF — export as text-based PDF or .docx.' };
    return { ok: true, text, parser: 'unpdf' };
  }
  if (isZipHeader(bytes)) return extractDocxFromZip(Buffer.from(bytes));
  const headText = Buffer.from(bytes.subarray(0, Math.min(bytes.length, 512))).toString('utf8').trimStart();
  if (headText.startsWith('{\\rtf')) {
    const text = extractRtfText(Buffer.from(bytes).toString('utf8'));
    return text.length >= 20 ? { ok: true, text, parser: 'rtf' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Could not extract text from RTF resume.' };
  }
  if (/^(<\?xml|<html|<!doctype|<w:wordDocument)/i.test(headText)) {
    const text = xmlToReadableText(Buffer.from(bytes).toString('utf8'));
    return text.length >= 20 ? { ok: true, text, parser: 'word_xml' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Could not extract text from XML/HTML file.' };
  }
  if (isOle2BinaryHeader(bytes)) {
    return { ok: false, code: 'LEGACY_DOC', status: 400, message: 'Legacy .doc binary format detected — save as .docx or PDF in Word/Google Docs and retry.' };
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const text = Buffer.from(bytes).toString('utf8').trim();
    return text.length >= 20 ? { ok: true, text, parser: 'plain_text' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Uploaded text file is too short.' };
  }
  return { ok: false, code: 'UNSUPPORTED_FORMAT', status: 400, message: 'Unsupported file format. Upload a .pdf, .docx, .rtf, or .txt resume.' };
}
