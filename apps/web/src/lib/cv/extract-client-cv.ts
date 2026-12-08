import type { BaseCvProfile, ProfileLoop } from '@ja/core/types';
import type { Tier0Extraction } from '../../../../../packages/core/src/cv-extract';
import { parseResumeTextToBaseCv, suggestLoopsFromBaseCv } from './parse-cv';
import {
  extractDocxTier0WithDecompressor,
  extractRtfText,
  isOle2BinaryHeader,
  isZipHeader,
  xmlToReadableText,
} from './resume-text-utils';

export type LocalExtractAttempt =
  | { handled: true; ok: true; baseCv: BaseCvProfile; loops: ProfileLoop[]; charCount: number }
  | { handled: true; ok: false; message: string }
  | { handled: false };

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });

async function inflateRawWeb(slice: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream unavailable');
  const copy = new Uint8Array(slice.byteLength);
  copy.set(slice);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function buildParsedResult(rawText: string, fileName: string, tier0?: Tier0Extraction): LocalExtractAttempt {
  const clean = rawText.trim();
  if (clean.length < 20) return { handled: false };
  const baseCv = parseResumeTextToBaseCv(clean, fileName, tier0);
  return { handled: true, ok: true, baseCv, loops: suggestLoopsFromBaseCv(baseCv), charCount: clean.length };
}

export async function tryParseResumeLocally(file: File): Promise<LocalExtractAttempt> {
  if (typeof file.arrayBuffer !== 'function') return { handled: false };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const lower = file.name.toLowerCase();

  if (isZipHeader(bytes)) {
    if (typeof DecompressionStream === 'undefined') return { handled: false };
    try {
      const tier0 = await extractDocxTier0WithDecompressor(bytes, inflateRawWeb);
      return tier0.plainText.trim().length >= 20
        ? buildParsedResult(tier0.plainText, file.name, tier0)
        : { handled: true, ok: false, message: 'No selectable text found in that DOCX (check it is not only a pasted image).' };
    } catch {
      return { handled: false };
    }
  }
  const headText = UTF8_DECODER.decode(bytes.subarray(0, Math.min(bytes.length, 512))).trimStart();
  if (headText.startsWith('{\\rtf')) return buildParsedResult(extractRtfText(UTF8_DECODER.decode(bytes)), file.name);
  if (/^(<\?xml|<html|<!doctype|<w:wordDocument)/i.test(headText)) return buildParsedResult(xmlToReadableText(UTF8_DECODER.decode(bytes)), file.name);
  if (isOle2BinaryHeader(bytes)) {
    return { handled: true, ok: false, message: 'Legacy .doc binary format detected — save as .docx or PDF in Word/Google Docs and retry.' };
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return buildParsedResult(UTF8_DECODER.decode(bytes), file.name);
  return { handled: false };
}
