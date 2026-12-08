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
  readonly theme?: CvVisualTheme | string | undefined;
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

/** Alias for {@link generateDocxBuffer}. */
export const generateDocx = generateDocxBuffer;

function buildDocument(payload: DocxResumePayload, ctx: RenderCtx): Document {
  return new Document({
    title: payload.contact.full_name,
    styles: documentStyles(ctx.font, ctx.profile),
    numbering: bulletNumbering(),
    sections: [{
      properties: {
        page: {
          size: { width: ctx.layout.page_width_twips, height: ctx.layout.page_height_twips },
          margin: {
            top: ctx.profile.marginTopTwips,
            right: ctx.profile.marginRightTwips,
            bottom: ctx.profile.marginBottomTwips,
            left: ctx.profile.marginLeftTwips,
          },
        },
      },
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
  const displayName = ctx.profile.uppercaseName ? contact.full_name.toUpperCase() : contact.full_name;
  const rows: Paragraph[] = [
    new Paragraph({
      style: 'CvCandidateName',
      alignment: align,
      spacing: { before: 0, after: 40 },
      ...(rtl ? { bidirectional: true } : {}),
      children: [new TextRun({ ...runOptions(displayName, ctx.font, rtl), size: ctx.profile.nameSizeHp, bold: true, color: ctx.profile.nameColor })],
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
    if (idx > 0) out.push(new TextRun({ text: ctx.profile.contactSeparator, font: ctx.font, size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
    out.push(tok.href ? linkRun(tok.label, tok.href, ctx) : new TextRun({ ...runOptions(tok.label, ctx.font, rtl), size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
  });
  return out;
}

function linkRun(label: string, href: string, ctx: RenderCtx, sizeHp = ctx.profile.contactSizeHp): ExternalHyperlink {
  return new ExternalHyperlink({
    link: href,
    children: [new TextRun({ text: label, font: ctx.font, size: sizeHp, color: ctx.profile.linkColor, underline: { type: UnderlineType.SINGLE } })],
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

function resolveEntryLines(entry: DocxEntry, ctx: RenderCtx): {
  readonly primary: string;
  readonly rightTop?: string;
  readonly secondary?: string;
  readonly rightSub?: string;
} {
  const companyLine = entry.company ? (entry.location ? `${entry.company} · ${entry.location}` : entry.company) : entry.subtitle;
  const dateText = entry.period ?? entry.meta;
  if (ctx.profile.companyFirst && ctx.profile.uppercaseCompany && entry.company) {
    return {
      primary: entry.company.toUpperCase(),
      ...(entry.location ? { rightTop: entry.location } : {}),
      secondary: entry.title,
      ...(dateText ? { rightSub: dateText } : {}),
    };
  }
  if (ctx.profile.companyFirst && companyLine) {
    const rightTop = [entry.location ? companyLine : entry.company, dateText].filter(Boolean).length
      ? (entry.company && dateText ? `${entry.location ? `${entry.location} · ` : ''}${dateText}` : dateText)
      : undefined;
    return {
      primary: entry.company ?? companyLine,
      ...(rightTop ? { rightTop } : {}),
      secondary: entry.title,
    };
  }
  return {
    primary: entry.title,
    ...(dateText ? { rightTop: dateText } : {}),
    ...(!ctx.profile.compactEntryHeader && companyLine ? { secondary: companyLine } : {}),
  };
}

function buildTabbedLineParagraph(
  leftText: string,
  rightText: string | undefined,
  opts: { readonly bold: boolean; readonly italics: boolean; readonly sizeHp: number; readonly before: number; readonly after: number; readonly color: string },
  ctx: RenderCtx,
): Paragraph {
  const rtl = isRtl(leftText, ctx.layout);
  const usableWidth = usableContentWidth(ctx.layout.page_width_twips, ctx.profile);
  const children: TextRun[] = [new TextRun({ ...runOptions(leftText, ctx.font, rtl), bold: opts.bold, italics: opts.italics, size: opts.sizeHp, color: opts.color })];
  if (rightText) {
    const rtlProps = rtl
      ? { font: { ascii: ctx.font, hAnsi: ctx.font, cs: ctx.font }, rightToLeft: true, language: { value: 'ar-SA', bidirectional: 'ar-SA' } }
      : { font: ctx.font };
    children.push(new TextRun({ ...rtlProps, children: [new Tab(), rightText], italics: ctx.profile.dateItalic, size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor }));
  }
  return new Paragraph({
    ...paragraphDirection(rtl),
    tabStops: [{ type: ctx.layout.rtl ? TabStopType.LEFT : TabStopType.RIGHT, position: usableWidth }],
    spacing: { before: opts.before, after: opts.after },
    keepNext: true,
    children,
  });
}

function entryRows(entry: DocxEntry, ctx: RenderCtx): Paragraph[] {
  const lines = resolveEntryLines(entry, ctx);
  const rows: Paragraph[] = [
    ctx.profile.compactEntryHeader && !ctx.profile.companyFirst && entry.subtitle
      ? compactHeaderParagraph(entry.title, entry.subtitle, entry.period ?? entry.meta, ctx)
      : buildTabbedLineParagraph(lines.primary, lines.rightTop, { bold: true, italics: false, sizeHp: ctx.profile.entrySizeHp, before: 80, after: 20, color: ctx.profile.bodyColor }, ctx),
  ];
  if (lines.secondary) {
    rows.push(buildTabbedLineParagraph(lines.secondary, lines.rightSub, { bold: false, italics: ctx.profile.roleItalic, sizeHp: ctx.profile.subtitleSizeHp, before: 0, after: 30, color: ctx.profile.contactMutedColor }, ctx));
  }
  if (entry.url) {
    const href = /^https?:\/\//i.test(entry.url) ? entry.url : `https://${entry.url}`;
    rows.push(new Paragraph({ spacing: { after: 30 }, children: [linkRun(entry.url, href, ctx, ctx.profile.subtitleSizeHp)] }));
  }
  for (const p of entry.paragraphs) rows.push(bodyParagraph(p, ctx));
  for (const b of entry.bullets) rows.push(bulletParagraph(b, ctx));
  return rows;
}

function compactHeaderParagraph(role: string, companyLine: string, dateText: string | undefined, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(role, ctx.layout);
  const usableWidth = usableContentWidth(ctx.layout.page_width_twips, ctx.profile);
  const children: TextRun[] = [
    new TextRun({ ...runOptions(role, ctx.font, rtl), bold: true, size: ctx.profile.entrySizeHp, color: ctx.profile.bodyColor }),
    new TextRun({ ...runOptions(`, ${companyLine}`, ctx.font, rtl), italics: true, size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor }),
  ];
  if (dateText) {
    children.push(new TextRun({ font: ctx.font, children: [new Tab(), dateText], italics: ctx.profile.dateItalic, size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor }));
  }
  return new Paragraph({
    ...paragraphDirection(rtl),
    tabStops: [{ type: ctx.layout.rtl ? TabStopType.LEFT : TabStopType.RIGHT, position: usableWidth }],
    spacing: { before: 80, after: 20 },
    keepNext: true,
    children,
  });
}

function buildRichTextRuns(text: string, ctx: RenderCtx, rtl: boolean): TextRun[] {
  const runs: TextRun[] = [];
  let idx = 0;
  const boldRe = /\*\*([^*]+)\*\*/g;
  for (let m = boldRe.exec(text); m !== null; m = boldRe.exec(text)) {
    if (m.index > idx) {
      runs.push(new TextRun({ ...runOptions(text.slice(idx, m.index), ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }));
    }
    if (m[1]) {
      runs.push(new TextRun({ ...runOptions(m[1], ctx.font, rtl), bold: true, size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }));
    }
    idx = m.index + m[0].length;
  }
  if (idx < text.length || runs.length === 0) {
    runs.push(new TextRun({ ...runOptions(text.slice(idx), ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }));
  }
  return runs;
}

function bodyParagraph(text: string, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(text, ctx.layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    spacing: { after: 40, line: ctx.profile.lineSpacingTwips },
    children: buildRichTextRuns(text, ctx, rtl),
  });
}

function bulletParagraph(text: string, ctx: RenderCtx): Paragraph {
  const rtl = isRtl(text, ctx.layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    numbering: { reference: BULLET_REFERENCE, level: 0 },
    indent: { left: 360, hanging: 180 },
    spacing: { after: ctx.profile.bulletSpacingAfterTwips, line: ctx.profile.lineSpacingTwips },
    children: buildRichTextRuns(text, ctx, rtl),
  });
}

function isRtl(text: string, layout: DocxLayoutProfile): boolean {
  return layout.rtl || containsArabic(text);
}
