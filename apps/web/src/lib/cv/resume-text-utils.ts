import {
  decodeXmlEntities,
  unpackDocxBytes,
  unpackWordXmlMap,
  type Tier0Extraction,
  type ZipDecompressor,
} from '../../../../../packages/core/src/cv-extract';

export type TextDecompressor = ZipDecompressor;
export { decodeXmlEntities };

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const LATIN1_DECODER = new TextDecoder('latin1');

export function xmlToReadableText(xml: string): string {
  const tier0 = unpackWordXmlMap(new Map([['word/document.xml', xml]]));
  if (tier0.plainText.trim().length > 0) return tier0.plainText.trim();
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

export function extractRtfText(raw: string): string {
  return raw
    .replace(/\{\\\*\\[^}]+\}/g, ' ')
    .replace(/\\(?:par|line|tab)\b/g, '\n')
    .replace(/\\'([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = LATIN1_DECODER.decode(bytes.subarray(0, Math.min(bytes.length, 64)));
  return head.includes('%PDF-');
}

export function isZipHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);
}

export function isOle2BinaryHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
}

export async function extractDocxTier0WithDecompressor(
  bytes: Uint8Array,
  decompress?: TextDecompressor,
): Promise<Tier0Extraction> {
  return unpackDocxBytes(bytes, decompress);
}

export async function extractDocxXmlWithDecompressor(
  bytes: Uint8Array,
  decompress: TextDecompressor,
): Promise<string> {
  const tier0 = await unpackDocxBytes(bytes, decompress);
  return tier0.plainText;
}

export function decodeUtf8Bytes(bytes: Uint8Array): string {
  return UTF8_DECODER.decode(bytes);
}
