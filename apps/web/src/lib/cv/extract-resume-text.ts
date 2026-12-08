import mammoth from 'mammoth';
import { inflateRawSync } from 'node:zlib';
import type { Tier0Extraction } from '../../../../../packages/core/src/cv-extract';
import { extractPdfLayout } from './extract-pdf-layout';
import {
  extractDocxTier0WithDecompressor,
  extractRtfText,
  hasPdfHeader,
  isOle2BinaryHeader,
  isZipHeader,
  xmlToReadableText,
} from './resume-text-utils';

export type ExtractOutcome =
  | { ok: true; text: string; parser: string; extraction?: Tier0Extraction }
  | { ok: false; code: 'UNSUPPORTED_FORMAT' | 'LEGACY_DOC' | 'EMPTY_TEXT' | 'PARSE_FAILED'; message: string; status: number };

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);

async function extractDocxFromZip(bytes: Uint8Array): Promise<ExtractOutcome> {
  let tier0: Tier0Extraction | undefined;
  try {
    tier0 = await extractDocxTier0WithDecompressor(bytes, inflateNode);
  } catch {
    tier0 = undefined;
  }
  const tier0Text = tier0?.plainText.trim() ?? '';
  if (tier0Text.length >= 20 && tier0) {
    return { ok: true, text: tier0Text, parser: 'docx_tier0', extraction: tier0 };
  }
  try {
    const out = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    const mammothText = out.value?.trim() ?? '';
    if (mammothText.length >= 20) return { ok: true, text: mammothText, parser: 'mammoth' };
  } catch { /* fall through */ }
  return { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'No selectable text found in that DOCX (check it is not only a pasted image).' };
}

export async function extractResumeFromBytes(bytes: Uint8Array, name: string): Promise<ExtractOutcome> {
  const lower = name.toLowerCase();
  if (hasPdfHeader(bytes)) {
    const { extraction, parser } = await extractPdfLayout(bytes);
    if (extraction.plainText.length < 20) {
      return { ok: false, code: 'EMPTY_TEXT', status: 422, message: 'No selectable text in PDF — export as text-based PDF or .docx.' };
    }
    return { ok: true, text: extraction.plainText, parser, extraction };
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
