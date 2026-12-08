import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AlignmentType, BorderStyle, LevelFormat, type IBorderOptions, type INumberingOptions, type IStylesOptions } from 'docx';
import { z } from 'zod';
import { CountryPackIdSchema, type CountryPackId } from '../types/common';
import { resolveDocxThemeProfile, type DocxThemeProfile } from './theme-profiles';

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

export function applyLayoutOverrides(
  layout: DocxLayoutProfile,
  paperSize?: 'letter' | 'A4' | 'a4',
  rtlOverride?: boolean,
): DocxLayoutProfile {
  const paper = paperSize ? (paperSize === 'letter' ? 'letter' : 'a4') : layout.paper;
  const isLetter = paper === 'letter';
  return {
    ...layout,
    paper,
    page_width_twips: isLetter ? LETTER_WIDTH_TWIPS : A4_WIDTH_TWIPS,
    page_height_twips: isLetter ? LETTER_HEIGHT_TWIPS : A4_HEIGHT_TWIPS,
    rtl: rtlOverride ?? layout.rtl,
  };
}

export function orderSections<T extends { readonly key: string; readonly entries?: readonly unknown[] }>(
  sections: readonly T[],
  order: readonly string[],
  skillsPosition?: 'top' | 'bottom',
): T[] {
  const rank = buildRankMap(order, skillsPosition);
  const tail = order.length + 10;
  const sorted = [...sections].sort(
    (left, right) => sectionRank(rank, left.key, tail) - sectionRank(rank, right.key, tail),
  );
  return ensureExperienceBeforeEducation(sorted);
}

export function documentStyles(font: string, themeProfile?: DocxThemeProfile): IStylesOptions {
  const profile = themeProfile ?? resolveDocxThemeProfile();
  return {
    default: {
      document: { run: { font, size: profile.bodySizeHp, color: profile.bodyColor } },
      heading1: { run: { font, size: profile.sectionSizeHp, bold: true, color: profile.sectionColor } },
      heading2: { run: { font, size: profile.entrySizeHp, bold: true, color: profile.bodyColor } },
    },
    paragraphStyles: [
      {
        id: 'CvCandidateName',
        name: 'CV Candidate Name',
        basedOn: 'Normal',
        next: 'Normal',
        run: { font, size: profile.nameSizeHp, bold: true, color: profile.nameColor },
      },
      {
        id: 'CvSectionHeading',
        name: 'CV Section Heading',
        basedOn: 'Heading1',
        next: 'Normal',
        run: { font, size: profile.sectionSizeHp, bold: true, color: profile.sectionColor },
      },
    ],
  };
}

export function bulletNumbering(bulletGlyph = '\u2022'): INumberingOptions {
  return {
    config: [{
      reference: BULLET_REFERENCE,
      levels: [{
        level: 0,
        format: LevelFormat.BULLET,
        text: bulletGlyph,
        alignment: AlignmentType.START,
        style: { paragraph: { indent: { left: 360, hanging: 180 } } },
      }],
    }],
  };
}

export function sectionBottomBorder(profile: DocxThemeProfile): { readonly bottom: IBorderOptions } {
  return { bottom: { style: BorderStyle.SINGLE, size: profile.ruleSizeEighthPt, space: 3, color: profile.ruleColor } };
}

export function headerAccentBorder(profile: DocxThemeProfile): { readonly bottom: IBorderOptions } | undefined {
  if (!profile.headerAccentRule) return undefined;
  return { bottom: { style: BorderStyle.SINGLE, size: 16, space: 4, color: profile.linkColor } };
}

function buildRankMap(order: readonly string[], skillsPosition?: 'top' | 'bottom'): Map<string, number> {
  const rank = new Map<string, number>();
  order.forEach((key, index) => rank.set(key, index));
  const expRank = rank.get('experience') ?? rank.get('employment');
  if (expRank !== undefined) {
    if (!rank.has('experience')) rank.set('experience', expRank);
    if (!rank.has('employment')) rank.set('employment', expRank);
  }
  if (skillsPosition === 'top') {
    const anchor = rank.get('experience') ?? rank.get('employment') ?? 1;
    rank.set('skills', Math.max(0, anchor - 0.5));
  } else if (skillsPosition === 'bottom') {
    const eduRank = rank.get('education') ?? order.length;
    rank.set('skills', eduRank + 0.5);
  }
  const base = Math.max(order.length, (rank.get('education') ?? order.length) + 1);
  if (!rank.has('certifications')) rank.set('certifications', base + 1);
  if (!rank.has('projects')) rank.set('projects', base + 2);
  if (!rank.has('awards')) rank.set('awards', base + 3);
  if (!rank.has('publications')) rank.set('publications', base + 4);
  if (!rank.has('languages')) rank.set('languages', base + 5);
  if (!rank.has('referees')) rank.set('referees', base + 9);
  return rank;
}

function ensureExperienceBeforeEducation<T extends { readonly key: string; readonly entries?: readonly unknown[] }>(
  sections: T[],
): T[] {
  const expIndex = sections.findIndex(
    (s) => (s.key === 'experience' || s.key === 'employment') && (s.entries?.length ?? 0) > 0,
  );
  const eduIndex = sections.findIndex((s) => s.key === 'education');
  if (expIndex === -1 || eduIndex === -1 || expIndex < eduIndex) return sections;
  const copy = [...sections];
  const [expSection] = copy.splice(expIndex, 1);
  if (expSection) copy.splice(eduIndex, 0, expSection);
  return copy;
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

export interface ContactToken {
  readonly label: string;
  readonly href?: string;
}

export function collectContactTokens(contact: {
  readonly location: string;
  readonly email?: string | undefined;
  readonly phone?: string | undefined;
  readonly linkedinUrl?: string | undefined;
  readonly githubUrl?: string | undefined;
  readonly portfolioUrl?: string | undefined;
}): ContactToken[] {
  const seen = new Set<string>();
  const list: ContactToken[] = [];
  const push = (label: string | undefined, href?: string): void => {
    const clean = label?.trim();
    if (!clean || seen.has(clean.toLowerCase())) return;
    seen.add(clean.toLowerCase());
    list.push(href ? { label: clean, href } : { label: clean });
  };
  for (const part of contact.location.split(/\s*[·|]\s*/)) {
    const isUrl = /^(https?:\/\/|linkedin\.com\/|github\.com\/)/i.test(part.trim());
    push(part, isUrl ? normalizeHref(part) : undefined);
  }
  if (contact.email) push(contact.email, `mailto:${contact.email}`);
  if (contact.phone) push(contact.phone);
  if (contact.linkedinUrl) push(contact.linkedinUrl, normalizeHref(contact.linkedinUrl));
  if (contact.githubUrl) push(contact.githubUrl, normalizeHref(contact.githubUrl));
  if (contact.portfolioUrl) push(contact.portfolioUrl, normalizeHref(contact.portfolioUrl));
  return list;
}

function normalizeHref(raw: string): string {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function templateDir(): string {
  const candidates = [dirname(fileURLToPath(import.meta.url)), process.cwd()];
  for (const start of candidates) {
    let dir = start;
    for (let depth = 0; depth < 12; depth += 1) {
      const packages = join(dir, 'country-packs/templates/docx');
      if (existsSync(packages)) return packages;
      const repo = join(dir, 'packages/country-packs/templates/docx');
      if (existsSync(repo)) return repo;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  throw new Error('docx layout templates were not found');
}
