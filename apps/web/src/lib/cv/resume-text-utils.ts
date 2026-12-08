export type TextDecompressor = (slice: Uint8Array) => Promise<Uint8Array>;

const ENTITY_MAP: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
};
const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const LATIN1_DECODER = new TextDecoder('latin1');

export function decodeXmlEntities(raw: string): string {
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

function findEocdOffset(view: DataView, len: number): number {
  const floor = Math.max(0, len - 65557);
  for (let i = len - 22; i >= floor; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

function shouldReadWordXml(name: string): boolean {
  return /^word\/(?:document\d*|header\d*|footer\d*|footnotes\d*|endnotes\d*)\.xml$/i.test(name);
}

function orderWordXmlPaths(entries: Map<string, string>): string[] {
  const keys = [...entries.keys()];
  const rank = (k: string): number => (k.includes('header') ? 0 : k.includes('document') ? 1 : 2);
  return keys.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

async function readZipEntryData(
  bytes: Uint8Array,
  view: DataView,
  localOffset: number,
  compSize: number,
  method: number,
  decompress: TextDecompressor,
): Promise<Uint8Array | null> {
  try {
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) return null;
    const nameLen = view.getUint16(localOffset + 26, true);
    const extraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + nameLen + extraLen;
    if (dataStart + compSize > bytes.length) return null;
    const slice = bytes.subarray(dataStart, dataStart + compSize);
    if (method === 0) return slice;
    return method === 8 ? await decompress(slice) : null;
  } catch {
    return null;
  }
}

export async function extractDocxXmlWithDecompressor(
  bytes: Uint8Array,
  decompress: TextDecompressor,
): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocdOffset(view, bytes.length);
  if (eocd < 0) return '';
  let offset = view.getUint32(eocd + 16, true);
  const xmlParts = new Map<string, string>();
  while (offset + 46 <= bytes.length && view.getUint32(offset, true) === 0x02014b50) {
    const method = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = UTF8_DECODER.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    if (shouldReadWordXml(name)) {
      const data = await readZipEntryData(bytes, view, localOffset, compSize, method, decompress);
      if (data) xmlParts.set(name, xmlToReadableText(UTF8_DECODER.decode(data)));
    }
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return orderWordXmlPaths(xmlParts).map((k) => xmlParts.get(k) ?? '').filter(Boolean).join('\n\n');
}
