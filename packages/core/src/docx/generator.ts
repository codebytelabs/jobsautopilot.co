import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx';
import type { CvVisualTheme } from '../types/studio-v3';
import { buildContactChildren, isRtl, sectionRows, type DocxRenderCtx } from './generator-sections';
import { runOptions } from './rtl-helpers';
import {
  applyLayoutOverrides, bulletNumbering, documentStyles, headerAccentBorder, loadDocxLayout, orderSections,
} from './styles';
import {
  DocxContactSchema, DocxEntrySchema, DocxResumePayloadSchema, DocxSectionSchema, DocxSkillGroupSchema,
  normalizeDocxInput, resolveDocxFont, resolveDocxThemeProfile,
  type DocxContact, type DocxEntry, type DocxResumePayload, type DocxSection, type DocxSkillGroup,
} from './theme-profiles';

export { DocxContactSchema, DocxEntrySchema, DocxResumePayloadSchema, DocxSectionSchema, DocxSkillGroupSchema };
export type { DocxContact, DocxEntry, DocxResumePayload, DocxSection, DocxSkillGroup };

export interface DocxGenerateOptions {
  readonly theme?: CvVisualTheme | string | undefined;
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

function buildDocument(payload: DocxResumePayload, ctx: DocxRenderCtx): Document {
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

function bodyChildren(payload: DocxResumePayload, ctx: DocxRenderCtx): Paragraph[] {
  const rows = contactRows(payload.contact, ctx);
  const ordered = orderSections(payload.sections, ctx.layout.section_order, payload.skills_position);
  for (const section of ordered) rows.push(...sectionRows(section, ctx));
  if (payload.refereesText && !ordered.some((s) => s.key === 'referees')) {
    rows.push(...sectionRows({ key: 'referees', heading: 'Referees', paragraphs: [payload.refereesText], entries: [] }, ctx));
  }
  return rows;
}

function contactRows(contact: DocxContact, ctx: DocxRenderCtx): Paragraph[] {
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
  if (contact.headline) {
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
