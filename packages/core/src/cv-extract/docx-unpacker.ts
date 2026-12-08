import type { ExtractedLink, ExtractedLinkKind, Tier0Block, Tier0ColumnRole, Tier0Extraction } from './types';

export type ZipDecompressor = (slice: Uint8Array) => Promise<Uint8Array>;

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: Array<XmlNode | string>;
}

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: false });
const ENTITY_MAP: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const SKIP_TAGS = new Set(['mc:Fallback', 'w:instrText', 'w:delText', 'wp:docPr', 'w:binData']);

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

function parseXmlTree(xml: string): XmlNode {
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

function parseRelsXml(xml: string): Map<string, string> {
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

function classifyLink(url: string): ExtractedLinkKind {
  if (url.startsWith('mailto:')) return 'email';
  if (/linkedin\.com/i.test(url)) return 'linkedin';
  if (/github\.com/i.test(url)) return 'github';
  if (/^https?:\/\//i.test(url)) return 'portfolio';
  return 'other';
}

function collectParagraphInline(
  node: XmlNode, rels: ReadonlyMap<string, string>, links: ExtractedLink[], out: string[],
): void {
  if (SKIP_TAGS.has(node.tag)) return;
  if (node.tag === 'w:t') {
    for (const ch of node.children) if (typeof ch === 'string') out.push(ch.replace(/\u00a0/g, ' '));
    return;
  }
  if (node.tag === 'w:tab') { out.push('\t'); return; }
  if (node.tag === 'w:br' || node.tag === 'w:cr') { out.push('\n'); return; }
  if (node.tag === 'w:hyperlink') {
    const rId = node.attrs['r:id'] ?? '';
    const url = rels.get(rId) ?? '';
    const inner: string[] = [];
    for (const ch of node.children) if (typeof ch !== 'string') collectParagraphInline(ch, rels, links, inner);
    const label = inner.join('').trim();
    if (url) {
      links.push({ text: label || url, url, kind: classifyLink(url) });
      if (/^https?:\/\//i.test(url) && label && !label.includes(url)) { out.push(`[${label}](${url})`); return; }
    }
    out.push(inner.join(''));
    return;
  }
  for (const ch of node.children) if (typeof ch !== 'string') collectParagraphInline(ch, rels, links, out);
}

function findChild(node: XmlNode, tag: string): XmlNode | undefined {
  return node.children.find((ch): ch is XmlNode => typeof ch !== 'string' && ch.tag === tag);
}

function extractParagraphProps(pNode: XmlNode): { isList: boolean; listLevel: number; isBold: boolean; styleName?: string } {
  const pPr = findChild(pNode, 'w:pPr');
  if (!pPr) return { isList: false, listLevel: 0, isBold: false };
  const styleNode = findChild(pPr, 'w:pStyle');
  const styleName = styleNode?.attrs['w:val'];
  const numPr = findChild(pPr, 'w:numPr');
  const ilvlNode = numPr ? findChild(numPr, 'w:ilvl') : undefined;
  const listLevel = ilvlNode ? Number.parseInt(ilvlNode.attrs['w:val'] ?? '0', 10) || 0 : 0;
  const rPr = findChild(pPr, 'w:rPr');
  const bNode = rPr ? findChild(rPr, 'w:b') : undefined;
  const isBold = Boolean(bNode && bNode.attrs['w:val'] !== '0');
  return { isList: Boolean(numPr), listLevel, isBold, ...(styleName ? { styleName } : {}) };
}

function collectTextboxes(node: XmlNode, rels: ReadonlyMap<string, string>, role: Tier0ColumnRole, blocks: Tier0Block[], links: ExtractedLink[]): void {
  for (const ch of node.children) {
    if (typeof ch === 'string' || SKIP_TAGS.has(ch.tag)) continue;
    if (ch.tag === 'w:txbxContent') { extractContainerChildren(ch, rels, role, blocks, links); continue; }
    collectTextboxes(ch, rels, role, blocks, links);
  }
}

function extractParagraph(
  pNode: XmlNode, rels: ReadonlyMap<string, string>, role: Tier0ColumnRole, blocks: Tier0Block[], links: ExtractedLink[],
): void {
  const props = extractParagraphProps(pNode);
  const pLinks: ExtractedLink[] = [];
  const rawParts: string[] = [];
  for (const ch of pNode.children) {
    if (typeof ch === 'string') continue;
    if (ch.tag === 'w:r' || ch.tag === 'w:hyperlink' || ch.tag === 'w:fldSimple') {
      collectParagraphInline(ch, rels, pLinks, rawParts);
      collectTextboxes(ch, rels, role, blocks, links);
    }
  }
  links.push(...pLinks);
  const text = rawParts.join('').replace(/[ ]+/g, ' ').replace(/\t /g, '\t').replace(/ \t/g, '\t').trim();
  if (!text) return;
  const formatted = props.isList && !/^[•*\-–—]\s+/.test(text) ? `- ${text}` : text;
  blocks.push({
    kind: props.isList ? 'list_item' : 'paragraph',
    text: formatted,
    columnRole: role,
    ...(props.isList ? { listLevel: props.listLevel } : {}),
    ...(props.isBold ? { isBold: true } : {}),
    ...(props.styleName ? { styleName: props.styleName } : {}),
    ...(pLinks.length > 0 ? { links: pLinks } : {}),
  });
}

function isLayoutTable(tblNode: XmlNode): boolean {
  const rows = tblNode.children.filter((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tr');
  if (rows.length !== 1) return false;
  const cells = rows[0]?.children.filter((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tc') ?? [];
  if (cells.length < 2) return false;
  let populated = 0;
  let hasRichCell = false;
  for (const tc of cells) {
    const childCount = tc.children.filter((c): c is XmlNode => typeof c !== 'string' && (c.tag === 'w:p' || c.tag === 'w:tbl')).length;
    const hasNested = tc.children.some((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tbl');
    const txtLen = tc.children.reduce((acc, c) => acc + (typeof c === 'string' ? 0 : c.tag === 'w:p' ? 1 : 0), 0);
    if (childCount > 0 && (hasNested || txtLen >= 3)) populated += 1;
    if (hasNested && childCount >= 4) hasRichCell = true;
  }
  return populated >= 2 && hasRichCell;
}

function extractTable(
  tblNode: XmlNode, rels: ReadonlyMap<string, string>, role: Tier0ColumnRole, blocks: Tier0Block[], links: ExtractedLink[],
): void {
  const rows = tblNode.children.filter((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tr');
  if (isLayoutTable(tblNode) && rows[0]) {
    const cells = rows[0].children.filter((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tc');
    const nonEmpty = cells.filter((c) => c.children.some((ch) => typeof ch !== 'string' && (ch.tag === 'w:tbl' || ch.tag === 'w:p')));
    cells.forEach((tc, idx) => {
      const colRole: Tier0ColumnRole = nonEmpty.length >= 2 && idx === 0 ? 'sidebar' : 'main';
      extractContainerChildren(tc, rels, colRole, blocks, links);
    });
    return;
  }
  for (const row of rows) {
    const cells = row.children.filter((c): c is XmlNode => typeof c !== 'string' && c.tag === 'w:tc');
    const cellBlocks = cells.map((tc) => {
      const out: Tier0Block[] = [];
      extractContainerChildren(tc, rels, role, out, links);
      return out;
    }).filter((b) => b.length > 0);
    if (cellBlocks.length === 0) continue;
    if (cellBlocks.length === 1) { blocks.push(...(cellBlocks[0] ?? [])); continue; }
    const last = cellBlocks[cellBlocks.length - 1] ?? [];
    const lead = cellBlocks.slice(0, -1).map((arr) => arr.map((b) => b.text).join(' ')).join(' | ').trim();
    if (last.length > 2 && lead) {
      const first = last[0]!;
      blocks.push({ kind: 'table_row', text: `${lead}\t${first.text}`, cells: [lead, first.text], columnRole: role });
      blocks.push(...last.slice(1));
    } else if (last.length === 2 && !last.some((b) => b.kind === 'list_item')) {
      const joined = `${last[0]!.text} | ${last[1]!.text}`;
      const rowText = lead ? `${lead}\t${joined}` : joined;
      blocks.push({ kind: 'table_row', text: rowText, cells: lead ? [lead, joined] : [joined], columnRole: role });
    } else {
      const cols = cellBlocks.map((arr) => arr.map((b) => b.text).join(' ').trim());
      blocks.push({ kind: 'table_row', text: cols.join('\t'), cells: cols, columnRole: role });
    }
  }
}

function extractContainerChildren(
  node: XmlNode, rels: ReadonlyMap<string, string>, role: Tier0ColumnRole, blocks: Tier0Block[], links: ExtractedLink[],
): void {
  for (const ch of node.children) {
    if (typeof ch === 'string' || SKIP_TAGS.has(ch.tag)) continue;
    if (ch.tag === 'w:p') { extractParagraph(ch, rels, role, blocks, links); continue; }
    if (ch.tag === 'w:tbl') { extractTable(ch, rels, role, blocks, links); continue; }
    extractContainerChildren(ch, rels, role, blocks, links);
  }
}

function orderXmlPaths(paths: string[]): string[] {
  const rank = (p: string): number => (p.includes('header') ? 0 : p.includes('document') ? 1 : p.includes('footer') ? 3 : 2);
  return paths.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export function unpackWordXmlMap(entries: ReadonlyMap<string, string>): Tier0Extraction {
  const xmlPaths = orderXmlPaths([...entries.keys()].filter((k) => k.endsWith('.xml')));
  const blocks: Tier0Block[] = [];
  const links: ExtractedLink[] = [];
  for (const xmlPath of xmlPaths) {
    const xml = entries.get(xmlPath);
    if (!xml) continue;
    const baseName = xmlPath.split('/').pop() ?? '';
    const relsPath = `word/_rels/${baseName}.rels`;
    const rels = entries.has(relsPath) ? parseRelsXml(entries.get(relsPath) ?? '') : new Map<string, string>();
    const tree = parseXmlTree(xml);
    const kindRole: Tier0ColumnRole = 'full';
    const before = blocks.length;
    extractContainerChildren(tree, rels, kindRole, blocks, links);
    if (xmlPath.includes('header')) for (let i = before; i < blocks.length; i += 1) blocks[i]!.kind = 'header';
    if (xmlPath.includes('footer')) for (let i = before; i < blocks.length; i += 1) blocks[i]!.kind = 'footer';
  }
  const plainText = blocks.map((b) => b.text).join('\n');
  const rawWordCount = (plainText.match(/\S+/g) ?? []).filter((w) => w !== '-').length;
  return { sourceFormat: 'docx', plainText, blocks, links, rawWordCount };
}

export async function unpackDocxBytes(bytes: Uint8Array, decompress?: ZipDecompressor): Promise<Tier0Extraction> {
  const entries = await unzipWordEntries(bytes, decompress);
  return unpackWordXmlMap(entries);
}
