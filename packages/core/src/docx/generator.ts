import {
  AlignmentType, Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, Tab, TabStopType, TextRun, UnderlineType,
  type ParagraphChild,
} from 'docx';
import type { CvVisualTheme } from '../types/studio-v3';
import { containsArabic, paragraphDirection, runOptions } from './rtl-helpers';
import {
  applyLayoutOverrides, BULLET_REFERENCE, bulletNumbering, collectContactTokens, documentStyles,
  headerAccentBorder, loadDocxLayout, orderSections, sectionBottomBorder, type DocxLayoutProfile,
} from './styles';
import {
  DocxContactSchema, DocxEntrySchema, DocxResumePayloadSchema, DocxSectionSchema, DocxSkillGroupSchema,
  normalizeDocxInput, resolveDocxFont, resolveDocxThemeProfile, usableContentWidth,
  type DocxContact, type DocxEntry, type DocxResumePayload, type DocxSection, type DocxSkillGroup, type DocxThemeProfile,
} from './theme-profiles';

export { DocxContactSchema, DocxEntrySchema, DocxResumePayloadSchema, DocxSectionSchema, DocxSkillGroupSchema };
export type { DocxContact, DocxEntry, DocxResumePayload, DocxSection, DocxSkillGroup };

export interface DocxGenerateOptions {
  readonly theme?: CvVisualTheme | undefined;
}

interface RenderCtx {
  readonly layout: DocxLayoutProfile;
  readonly profile: DocxThemeProfile;
  readonly font: string;
}

/** Build a .docx from structured resume JSON or CanonicalCvDocument. Never from a PDF. */
export async function generateDocxBuffer(input: unknown, options?: DocxGenerateOptions): Promise<Buffer> {
  const payload = normalizeDocxInput(input, options?.theme);
  const layout = applyLayoutOverrides(loadDocxLayout(payload.country_pack), payload.paper_size, payload.rtl);
  const profile = resolveDocxThemeProfile(payload.theme);
  return Packer.toBuffer(buildDocument(payload, { layout, profile, font: resolveDocxFont(profile, layout) }));
}

/** Base64 form of {@link generateDocxBuffer} for the Python bridge stdout. */
export async function generateDocxBase64(input: unknown, options?: DocxGenerateOptions): Promise<string> {
  const buffer = await generateDocxBuffer(input, options);
  return buffer.toString('base64');
}

function buildDocument(payload: DocxResumePayload, ctx: RenderCtx): Document {
  const m = ctx.profile.marginTwips;
  return new Document({
    title: payload.contact.full_name,
    styles: documentStyles(ctx.font, ctx.profile),
    numbering: bulletNumbering(),
    sections: [{
      properties: { page: { size: { width: ctx.layout.page_width_twips, height: ctx.layout.page_height_twips }, margin: { top: m, right: m, bottom: m, left: m } } },
      children: bodyChildren(payload, ctx),
    }],
  });
}

function bodyChildren(payload: DocxResumePayload, ctx: RenderCtx): Paragraph[] {
  const rows = contactRows(payload.contact, ctx);
  const ordered = orderSections(payload.sections, ctx.layout.section_order, payload.skills_position);
  for (const section of ordered) rows.push(...sectionRows(section, ctx));
  if (payload.refereesText && !ordered.some((s) => s.key === 'referees')) {
    rows.push(...sectionRows({ key: 'referees', heading: 'Referees', paragraphs: [payload.refereesText], entries: [] }, ctx));
  }
  return rows;
}

function contactRows(contact: DocxContact, ctx: RenderCtx): Paragraph[] {
  const rtl = isRtl(contact.full_name, ctx.layout);
  const align = rtl ? AlignmentType.RIGHT : ctx.profile.nameCentered ? AlignmentType.CENTER : AlignmentType.START;
  const rows: Paragraph[] = [
    new Paragraph({
      style: 'CvCandidateName',
      alignment: align,
      spacing: { before: 0, after: 40 },
      ...(rtl ? { bidirectional: true } : {}),
      children: [new TextRun({ ...runOptions(contact.full_name, ctx.font, rtl), size: ctx.profile.nameSizeHp, bold: true, color: ctx.profile.nameColor })],
    }),
  ];
  if (contact.headline && !ctx.profile.nameCentered) {
    rows.push(new Paragraph({
      alignment: align,
      spacing: { after: 40 },
      children: [new TextRun({ ...runOptions(contact.headline, ctx.font, rtl), size: ctx.profile.entrySizeHp, color: ctx.profile.contactMutedColor })],
    }));
  }
  const accent = headerAccentBorder(ctx.profile);
  rows.push(new Paragraph({
    alignment: align,
    ...(accent ? { border: accent } : {}),
    spacing: { after: 80 },
    ...(rtl ? { bidirectional: true } : {}),
    children: buildContactChildren(contact, ctx, rtl),
  }));
  return rows;
}

function buildContactChildren(contact: DocxContact, ctx: RenderCtx, rtl: boolean): ParagraphChild[] {
  const out: ParagraphChild[] = [];
  collectContactTokens(contact).forEach((tok, idx) => {
    if (idx > 0) out.push(new TextRun({ text: ' \u00b7 ', font: ctx.font, size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
    out.push(tok.href ? linkRun(tok.label, tok.href, ctx) : new TextRun({ ...runOptions(tok.label, ctx.font, rtl), size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
  });
  return out;
}

function linkRun(label: string, href: string, ctx: RenderCtx): ExternalHyperlink {
  return new ExternalHyperlink({
    link: href,
    children: [new TextRun({ text: label, font: ctx.font, size: ctx.profile.contactSizeHp, color: ctx.profile.linkColor, underline: { type: UnderlineType.SINGLE } })],
  });
}

function sectionRows(section: DocxSection, ctx: RenderCtx): Paragraph[] {
  const rtl = isRtl(section.heading, ctx.layout);
  const align = rtl ? AlignmentType.RIGHT : ctx.profile.sectionCentered ? AlignmentType.CENTER : AlignmentType.START;
  const rows: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: align,
      border: sectionBottomBorder(ctx.profile),
      spacing: { before: 120, after: 60 },
      keepNext: true,
      ...(rtl ? { bidirectional: true } : {}),
      children: [new TextRun({ ...runOptions(section.heading.toUpperCase(), ctx.font, rtl), size: ctx.profile.sectionSizeHp, bold: true, color: ctx.profile.sectionColor })],
    }),
  ];
  if (section.skillGroups?.length) {
    for (const g of section.skillGroups) rows.push(skillGroupParagraph(g.category, g.skills.join(', '), ctx));
  } else {
    const isSkills = section.key === 'skills' || section.key === 'competencies';
    for (const p of section.paragraphs) rows.push(isSkills ? maybeSkillParagraph(p, ctx) : bodyParagraph(p, ctx));
  }
  for (const entry of section.entries) rows.push(...entryRows(entry, ctx));
  return rows;
}

function maybeSkillParagraph(text: string, ctx: RenderCtx): Paragraph {
  const match = /^([^:]{2,36}):\s+(.+)$/.exec(text);
  if (!match?.[1] || !match[2] || /^https?$/i.test(match[1])) return bodyParagraph(text, ctx);
  return skillGroupParagraph(match[1], match[2], ctx);
}

function skillGroupParagraph(category: string, items: string, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(items, ctx.layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    spacing: { after: 40, line: ctx.profile.lineSpacingTwips },
    children: [
      new TextRun({ ...runOptions(`${category}: `, ctx.font, rtl), bold: true, size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }),
      new TextRun({ ...runOptions(items, ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }),
    ],
  });
}

function entryRows(entry: DocxEntry, ctx: RenderCtx): Paragraph[] {
  const companyLine = entry.company ? (entry.location ? `${entry.company} \u00b7 ${entry.location}` : entry.company) : entry.subtitle;
  const dateText = entry.period ?? entry.meta;
  const rows: Paragraph[] = [entryHeaderParagraph(entry.title, companyLine, dateText, ctx)];
  const secondLine = ctx.profile.companyFirst && companyLine ? entry.title : !ctx.profile.compactEntryHeader && !ctx.profile.companyFirst ? companyLine : undefined;
  if (secondLine) {
    const rtl = isRtl(secondLine, ctx.layout);
    rows.push(new Paragraph({
      ...paragraphDirection(rtl),
      spacing: { after: 30 },
      keepNext: true,
      children: [new TextRun({ ...runOptions(secondLine, ctx.font, rtl), size: ctx.profile.subtitleSizeHp, italics: true, color: ctx.profile.contactMutedColor })],
    }));
  }
  for (const p of entry.paragraphs) rows.push(bodyParagraph(p, ctx));
  for (const b of entry.bullets) rows.push(bulletParagraph(b, ctx));
  return rows;
}

function entryHeaderParagraph(role: string, companyLine: string | undefined, dateText: string | undefined, ctx: RenderCtx): Paragraph {
  const primary = ctx.profile.companyFirst && companyLine ? companyLine : role;
  const rtl = isRtl(primary, ctx.layout);
  const usableWidth = usableContentWidth(ctx.layout.page_width_twips, ctx.profile);
  const children: TextRun[] = [new TextRun({ ...runOptions(primary, ctx.font, rtl), bold: true, size: ctx.profile.entrySizeHp, color: ctx.profile.bodyColor })];
  if (ctx.profile.compactEntryHeader && companyLine) {
    children.push(new TextRun({ ...runOptions(`, ${companyLine}`, ctx.font, rtl), italics: true, size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor }));
  }
  if (dateText) {
    const rtlProps = rtl
      ? { font: { ascii: ctx.font, hAnsi: ctx.font, cs: ctx.font }, rightToLeft: true, language: { value: 'ar-SA', bidirectional: 'ar-SA' } }
      : { font: ctx.font };
    children.push(new TextRun({ ...rtlProps, children: [new Tab(), dateText], italics: ctx.profile.dateItalic, size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor }));
  }
  return new Paragraph({
    ...paragraphDirection(rtl),
    tabStops: [{ type: ctx.layout.rtl ? TabStopType.LEFT : TabStopType.RIGHT, position: usableWidth }],
    spacing: { before: 80, after: 20 },
    keepNext: true,
    children,
  });
}

function bodyParagraph(text: string, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(text, ctx.layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    spacing: { after: 40, line: ctx.profile.lineSpacingTwips },
    children: [new TextRun({ ...runOptions(text, ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor })],
  });
}

function bulletParagraph(text: string, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(text, ctx.layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    numbering: { reference: BULLET_REFERENCE, level: 0 },
    indent: { left: 360, hanging: 180 },
    spacing: { after: 40, line: ctx.profile.lineSpacingTwips },
    children: [new TextRun({ ...runOptions(text, ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor })],
  });
}

function isRtl(text: string, layout: DocxLayoutProfile): boolean {
  return layout.rtl || containsArabic(text);
}
