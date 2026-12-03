import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LevelFormat, type INumberingOptions, type IStylesOptions } from 'docx';
import { z } from 'zod';
import { CountryPackIdSchema, type CountryPackId } from '../types/common';

export const BULLET_REFERENCE = 'ja-bullets';
export const LETTER_WIDTH_TWIPS = 12240;
export const LETTER_HEIGHT_TWIPS = 15840;
export const A4_WIDTH_TWIPS = 11906;
export const A4_HEIGHT_TWIPS = 16838;

export const DocxLayoutSchema = z.object({
  pack_id: CountryPackIdSchema,
  paper: z.enum(['letter', 'a4']),
  page_width_twips: z.number().int().positive(),
  page_height_twips: z.number().int().positive(),
  date_format: z.string().min(1),
  rtl: z.boolean(),
  font_family: z.string().min(1),
  section_order: z.array(z.string().min(1)).min(1),
  single_column: z.literal(true),
  contact_in_body: z.literal(true),
  floating_text_boxes: z.literal(false),
});
export type DocxLayoutProfile = z.infer<typeof DocxLayoutSchema>;

export function loadDocxLayout(packId: CountryPackId): DocxLayoutProfile {
  const raw: unknown = JSON.parse(readFileSync(join(templateDir(), `${packId}.json`), 'utf8'));
  const layout = DocxLayoutSchema.parse(raw);
  assertLayout(layout, packId);
  return layout;
}

export function orderSections<T extends { readonly key: string }>(
  sections: readonly T[],
  order: readonly string[],
): T[] {
  const rank = new Map(order.map((key, index) => [key, index]));
  const tail = order.length;
  return [...sections].sort(
    (left, right) => sectionRank(rank, left.key, tail) - sectionRank(rank, right.key, tail),
  );
}

export function documentStyles(font: string): IStylesOptions {
  return {
    default: {
      document: { run: { font, size: 22 } },
      heading1: { run: { font, size: 32, bold: true } },
      heading2: { run: { font, size: 26, bold: true } },
    },
  };
}

export function bulletNumbering(): INumberingOptions {
  return {
    config: [
      {
        reference: BULLET_REFERENCE,
        levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022' }],
      },
    ],
  };
}

function sectionRank(rank: ReadonlyMap<string, number>, key: string, fallback: number): number {
  return rank.get(key) ?? fallback;
}

function assertLayout(layout: DocxLayoutProfile, packId: CountryPackId): void {
  if (layout.pack_id !== packId) throw new Error(`docx layout pack_id mismatch: ${layout.pack_id}`);
  assertPaper(layout);
  if (packId === 'gulf_mena' && !layout.rtl) throw new Error('gulf_mena layout must set rtl');
  if (packId !== 'gulf_mena' && layout.rtl) throw new Error(`${packId} layout must be ltr`);
}

function assertPaper(layout: DocxLayoutProfile): void {
  const letter = layout.paper === 'letter';
  const width = letter ? LETTER_WIDTH_TWIPS : A4_WIDTH_TWIPS;
  const height = letter ? LETTER_HEIGHT_TWIPS : A4_HEIGHT_TWIPS;
  if (layout.page_width_twips !== width || layout.page_height_twips !== height) {
    throw new Error(`${layout.pack_id} page size does not match ${layout.paper}`);
  }
  if ((layout.pack_id === 'us') !== letter) throw new Error(`${layout.pack_id} paper does not match pack`);
}

function templateDir(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 6; depth += 1) {
    const packages = join(dir, 'country-packs/templates/docx');
    if (existsSync(packages)) return packages;
    const repo = join(dir, 'packages/country-packs/templates/docx');
    if (existsSync(repo)) return repo;
    dir = dirname(dir);
  }
  throw new Error('docx layout templates were not found');
}
