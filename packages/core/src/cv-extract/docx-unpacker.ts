import type { ExtractedLink, ExtractedLinkKind, Tier0Block, Tier0ColumnRole, Tier0Extraction } from './types';
import {
  decodeXmlEntities,
  findChild,
  parseRelsXml,
  parseXmlTree,
  unzipWordEntries,
  type XmlNode,
  type ZipDecompressor,
} from './docx-xml-zip';

export { decodeXmlEntities, unzipWordEntries, type ZipDecompressor };

const SKIP_TAGS = new Set(['mc:Fallback', 'w:instrText', 'w:delText', 'wp:docPr', 'w:binData']);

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
