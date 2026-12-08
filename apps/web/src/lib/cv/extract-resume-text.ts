import mammoth from 'mammoth';
import { inflateRawSync } from 'node:zlib';
import { extractText } from 'unpdf';
import {
  extractDocxXmlWithDecompressor,
  extractRtfText,
  hasPdfHeader,
  isOle2BinaryHeader,
  isZipHeader,
  xmlToReadableText,
} from './resume-text-utils';

export type ExtractOutcome =
  | { ok: true; text: string; parser: string }
  | { ok: false; code: 'UNSUPPORTED_FORMAT' | 'LEGACY_DOC' | 'EMPTY_TEXT' | 'PARSE_FAILED'; message: string; status: number };

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);

async function extractDocxFromZip(bytes: Uint8Array): Promise<ExtractOutcome> {
  let mammothText = '';
  try {
    const out = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    mammothText = out.value?.trim() ?? '';
  } catch {
    mammothText = '';
  }
  let xmlText = '';
  try {
    xmlText = (await extractDocxXmlWithDecompressor(bytes, inflateNode)).trim();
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
  if (isZipHeader(bytes)) return extractDocxFromZip(bytes);
  const headText = UTF8_DECODER.decode(bytes.subarray(0, Math.min(bytes.length, 512))).trimStart();
  if (headText.startsWith('{\\rtf')) {
    const text = extractRtfText(UTF8_DECODER.decode(bytes));
    return text.length >= 20 ? { ok: true, text, parser: 'rtf' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Could not extract text from RTF resume.' };
  }
  if (/^(<\?xml|<html|<!doctype|<w:wordDocument)/i.test(headText)) {
    const text = xmlToReadableText(UTF8_DECODER.decode(bytes));
    return text.length >= 20 ? { ok: true, text, parser: 'word_xml' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Could not extract text from XML/HTML file.' };
  }
  if (isOle2BinaryHeader(bytes)) {
    return { ok: false, code: 'LEGACY_DOC', status: 400, message: 'Legacy .doc binary format detected — save as .docx or PDF in Word/Google Docs and retry.' };
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const text = UTF8_DECODER.decode(bytes).trim();
    return text.length >= 20 ? { ok: true, text, parser: 'plain_text' } : { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'Uploaded text file is too short.' };
  }
  return { ok: false, code: 'UNSUPPORTED_FORMAT', status: 400, message: 'Unsupported file format. Upload a .pdf, .docx, .rtf, or .txt resume.' };
}
