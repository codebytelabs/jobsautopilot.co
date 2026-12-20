export type ZipDecompressor = (slice: Uint8Array) => Promise<Uint8Array>;

export interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: Array<XmlNode | string>;
}

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const ENTITY_MAP: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (m, k: string) => ENTITY_MAP[k] ?? m);
}

async function defaultWebDecompress(slice: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new Error('No DecompressionStream available');
  const copy = new Uint8Array(slice.byteLength);
  copy.set(slice);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function findEocdOffset(view: DataView, len: number): number {
  const floor = Math.max(0, len - 65557);
  for (let i = len - 22; i >= floor; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

async function readZipEntry(
  bytes: Uint8Array, view: DataView, localOffset: number, compSize: number, method: number, decompress: ZipDecompressor,
): Promise<Uint8Array | null> {
  try {
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) return null;
    const nameLen = view.getUint16(localOffset + 26, true);
    const extraLen = view.getUint16(localOffset + 28, true);
    const start = localOffset + 30 + nameLen + extraLen;
    if (start + compSize > bytes.length) return null;
    const slice = bytes.subarray(start, start + compSize);
    if (method === 0) return slice;
    return method === 8 ? await decompress(slice) : null;
  } catch {
    return null;
  }
}

function shouldKeepZipFile(name: string): boolean {
  return /^word\/(?:document\d*|header\d*|footer\d*|footnotes\d*|endnotes\d*)\.xml$/i.test(name)
    || /^word\/_rels\/[^/]+\.rels$/i.test(name);
}

export async function unzipWordEntries(bytes: Uint8Array, decompress?: ZipDecompressor): Promise<Map<string, string>> {
  const inflater = decompress ?? defaultWebDecompress;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocdOffset(view, bytes.length);
  const files = new Map<string, string>();
  if (eocd < 0) return files;
  let offset = view.getUint32(eocd + 16, true);
  while (offset + 46 <= bytes.length && view.getUint32(offset, true) === 0x02014b50) {
    const method = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = UTF8_DECODER.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    if (shouldKeepZipFile(name)) {
      const raw = await readZipEntry(bytes, view, localOffset, compSize, method, inflater);
      if (raw) files.set(name, UTF8_DECODER.decode(raw));
    }
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    if (m[1]) attrs[m[1]] = decodeXmlEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

export function parseXmlTree(xml: string): XmlNode {
  const root: XmlNode = { tag: '#root', attrs: {}, children: [] };
  const stack: XmlNode[] = [root];
  const tokenRe = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/)?([^\s/>]+)([^>]*?)(\/)?>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(xml)) !== null) {
    const top = stack[stack.length - 1] ?? root;
    if (m[1] !== undefined) { top.children.push(m[1]); continue; }
    if (m[6] !== undefined) { top.children.push(decodeXmlEntities(m[6])); continue; }
    const isClose = m[2] === '/';
    const tag = m[3] ?? '';
    const isSelf = m[5] === '/';
    if (isClose) {
      if (stack.length > 1 && top.tag === tag) stack.pop();
      else {
        const idx = stack.findLastIndex((n) => n.tag === tag);
        if (idx > 0) stack.length = idx;
      }
      continue;
    }
    const node: XmlNode = { tag, attrs: parseAttrs(m[4] ?? ''), children: [] };
    top.children.push(node);
    if (!isSelf) stack.push(node);
  }
  return root;
}

export function parseRelsXml(xml: string): Map<string, string> {
  const rels = new Map<string, string>();
  const tree = parseXmlTree(xml);
  const visit = (node: XmlNode): void => {
    if (node.tag === 'Relationship') {
      const id = node.attrs['Id'];
      const target = node.attrs['Target'];
      const type = node.attrs['Type'] ?? '';
      if (id && target && (type.includes('hyperlink') || /^(?:https?:|mailto:)/i.test(target))) {
        rels.set(id, target);
      }
    }
    for (const ch of node.children) if (typeof ch !== 'string') visit(ch);
  };
  visit(tree);
  return rels;
}

export function findChild(node: XmlNode, tag: string): XmlNode | undefined {
  return node.children.find((ch): ch is XmlNode => typeof ch !== 'string' && ch.tag === tag);
}
