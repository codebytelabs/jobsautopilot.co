import { extractText, getDocumentProxy } from 'unpdf';
import type { ExtractedLink, Tier0Block, Tier0ColumnRole, Tier0Extraction } from '../../../../../packages/core/src/cv-extract';

interface PdfItem {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function toPdfItems(rawItems: readonly unknown[]): PdfItem[] {
  const out: PdfItem[] = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as { str?: unknown; transform?: unknown; width?: unknown; height?: unknown };
    if (typeof rec.str !== 'string' || !rec.str.trim() || !Array.isArray(rec.transform)) continue;
    const x = Number(rec.transform[4] ?? 0);
    const y = Number(rec.transform[5] ?? 0);
    const w = typeof rec.width === 'number' ? rec.width : 0;
    const h = typeof rec.height === 'number' && rec.height > 0 ? rec.height : 10;
    out.push({ str: rec.str.replace(/\u00a0/g, ' '), x, y, w, h });
  }
  return out;
}

function detectGutterX(items: readonly PdfItem[]): number | null {
  if (items.length < 16) return null;
  const minX = Math.min(...items.map((i) => i.x));
  const maxX = Math.max(...items.map((i) => i.x + i.w));
  const span = maxX - minX;
  if (span < 220) return null;
  let bestGutter: number | null = null;
  let bestScore = -1;
  for (let ratio = 0.28; ratio <= 0.56; ratio += 0.04) {
    const g = minX + span * ratio;
    const left = items.filter((i) => i.x + i.w <= g + 4).length;
    const right = items.filter((i) => i.x >= g - 4).length;
    const crossing = items.filter((i) => i.x < g - 6 && i.x + i.w > g + 6).length;
    if (left >= 6 && right >= 8 && crossing <= items.length * 0.12) {
      const score = Math.min(left, right) - crossing * 3;
      if (score > bestScore) { bestScore = score; bestGutter = g; }
    }
  }
  return bestGutter;
}

function groupItemsToLines(items: readonly PdfItem[], role: Tier0ColumnRole): Tier0Block[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PdfItem[][] = [];
  for (const item of sorted) {
    const last = rows[rows.length - 1];
    const tol = Math.max(3, item.h * 0.48);
    if (last && Math.abs((last[0]?.y ?? 0) - item.y) <= tol) last.push(item);
    else rows.push([item]);
  }
  return rows.map((row): Tier0Block => {
    row.sort((a, b) => a.x - b.x);
    let line = '';
    for (let i = 0; i < row.length; i += 1) {
      const cur = row[i]!;
      const prev = row[i - 1];
      if (prev) {
        const gap = cur.x - (prev.x + prev.w);
        line += gap > Math.max(16, cur.h * 1.5) ? '\t' : gap > 1.5 ? ' ' : '';
      }
      line += cur.str;
    }
    const normalized = line.trim().replace(/^[•●▪▪]\s*/, '- ');
    const isList = normalized.startsWith('- ');
    return { kind: isList ? 'list_item' : role === 'sidebar' ? 'sidebar_block' : 'paragraph', text: normalized, columnRole: role };
  }).filter((b) => b.text.length > 0);
}

function splitPageColumns(items: readonly PdfItem[]): Tier0Block[] {
  const gutter = detectGutterX(items);
  if (gutter === null) return groupItemsToLines(items, 'full');
  const crossingYs = items.filter((i) => i.x < gutter - 8 && i.x + i.w > gutter + 8).map((i) => i.y);
  const splitY = crossingYs.length > 0 ? Math.min(...crossingYs) : Number.POSITIVE_INFINITY;
  const headerItems = items.filter((i) => i.y >= splitY && crossingYs.some((cy) => Math.abs(cy - i.y) < 12));
  const bodyItems = items.filter((i) => !headerItems.includes(i));
  const left = bodyItems.filter((i) => i.x + i.w <= gutter + 6);
  const right = bodyItems.filter((i) => i.x >= gutter - 6 && !left.includes(i));
  return [
    ...groupItemsToLines(headerItems, 'full'),
    ...groupItemsToLines(left, 'sidebar'),
    ...groupItemsToLines(right, 'main'),
  ];
}

function extractAnnotLinks(annots: readonly unknown[]): ExtractedLink[] {
  const out: ExtractedLink[] = [];
  for (const a of annots) {
    if (!a || typeof a !== 'object') continue;
    const rec = a as { subtype?: unknown; url?: unknown; unsafeUrl?: unknown };
    const url = typeof rec.url === 'string' ? rec.url : typeof rec.unsafeUrl === 'string' ? rec.unsafeUrl : '';
    if (rec.subtype === 'Link' && /^(?:https?:|mailto:)/i.test(url)) {
      const kind = url.startsWith('mailto:') ? 'email' : /linkedin\.com/i.test(url) ? 'linkedin' : /github\.com/i.test(url) ? 'github' : 'portfolio';
      out.push({ text: url, url, kind });
    }
  }
  return out;
}

export async function extractPdfLayout(bytes: Uint8Array): Promise<{ extraction: Tier0Extraction; parser: string }> {
  try {
    const doc = await getDocumentProxy(bytes);
    const blocks: Tier0Block[] = [];
    const links: ExtractedLink[] = [];
    for (let p = 1; p <= doc.numPages; p += 1) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      blocks.push(...splitPageColumns(toPdfItems(content.items)));
      try { links.push(...extractAnnotLinks(await page.getAnnotations())); } catch { /* ignore annotation errors */ }
    }
    const plainText = blocks.map((b) => b.text).join('\n').trim();
    if (plainText.length >= 20) {
      const rawWordCount = (plainText.match(/\S+/g) ?? []).filter((w) => w !== '-').length;
      return { extraction: { sourceFormat: 'pdf', plainText, blocks, links, rawWordCount }, parser: 'pdfjs_layout' };
    }
  } catch { /* fallback to unpdf text */ }
  const out = await extractText(bytes, { mergePages: true });
  const plainText = (typeof out.text === 'string' ? out.text : '').trim();
  const rawWordCount = (plainText.match(/\S+/g) ?? []).filter((w) => w !== '-').length;
  return {
    extraction: { sourceFormat: 'pdf', plainText, blocks: plainText ? [{ kind: 'paragraph', text: plainText }] : [], links: [], rawWordCount },
    parser: 'unpdf',
  };
}
