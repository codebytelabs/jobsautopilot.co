import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { z } from 'zod';
import { CountryPackIdSchema } from '../types/common';
import { containsArabic, paragraphDirection, runOptions } from './rtl-helpers';
import {
  BULLET_REFERENCE,
  bulletNumbering,
  documentStyles,
  loadDocxLayout,
  orderSections,
  type DocxLayoutProfile,
} from './styles';

export const DocxContactSchema = z.object({
  full_name: z.string().min(1),
  email: z.string().min(1),
  phone: z.string().min(1),
  location: z.string().min(1),
});
export type DocxContact = z.infer<typeof DocxContactSchema>;

export const DocxEntrySchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1).optional(),
  meta: z.string().min(1).optional(),
  paragraphs: z.array(z.string().min(1)).default([]),
  bullets: z.array(z.string().min(1)).default([]),
});
export type DocxEntry = z.infer<typeof DocxEntrySchema>;

export const DocxSectionSchema = z.object({
  key: z.string().min(1),
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).default([]),
  entries: z.array(DocxEntrySchema).default([]),
});
export type DocxSection = z.infer<typeof DocxSectionSchema>;

export const DocxResumePayloadSchema = z.object({
  country_pack: CountryPackIdSchema,
  contact: DocxContactSchema,
  sections: z.array(DocxSectionSchema).min(1),
});
export type DocxResumePayload = z.infer<typeof DocxResumePayloadSchema>;

type Heading = (typeof HeadingLevel)['HEADING_1'] | (typeof HeadingLevel)['HEADING_2'];

/** Build a .docx from structured resume JSON. Never from a PDF. */
export async function generateDocxBuffer(input: unknown): Promise<Buffer> {
  const payload = DocxResumePayloadSchema.parse(input);
  return Packer.toBuffer(buildDocument(payload, loadDocxLayout(payload.country_pack)));
}

/** Base64 form of {@link generateDocxBuffer} for the Python bridge stdout. */
export async function generateDocxBase64(input: unknown): Promise<string> {
  const buffer = await generateDocxBuffer(input);
  return buffer.toString('base64');
}

function buildDocument(payload: DocxResumePayload, layout: DocxLayoutProfile): Document {
  return new Document({
    title: payload.contact.full_name,
    styles: documentStyles(layout.font_family),
    numbering: bulletNumbering(),
    sections: [
      {
        properties: {
          page: {
            size: { width: layout.page_width_twips, height: layout.page_height_twips },
          },
        },
        children: bodyChildren(payload, layout),
      },
    ],
  });
}

function bodyChildren(payload: DocxResumePayload, layout: DocxLayoutProfile): Paragraph[] {
  const rows = contactRows(payload.contact, layout);
  const ordered = orderSections(payload.sections, layout.section_order);
  for (const section of ordered) rows.push(...sectionRows(section, layout));
  return rows;
}

function contactRows(contact: DocxContact, layout: DocxLayoutProfile): Paragraph[] {
  const line = `${contact.email} | ${contact.phone} | ${contact.location}`;
  return [
    textParagraph(contact.full_name, HeadingLevel.HEADING_1, layout),
    textParagraph(line, undefined, layout),
  ];
}

function sectionRows(section: DocxSection, layout: DocxLayoutProfile): Paragraph[] {
  const rows = [textParagraph(section.heading, HeadingLevel.HEADING_1, layout)];
  for (const paragraph of section.paragraphs) rows.push(textParagraph(paragraph, undefined, layout));
  for (const entry of section.entries) rows.push(...entryRows(entry, layout));
  return rows;
}

function entryRows(entry: DocxEntry, layout: DocxLayoutProfile): Paragraph[] {
  const rows = [textParagraph(entry.title, HeadingLevel.HEADING_2, layout)];
  appendText(rows, entry.subtitle, layout);
  appendText(rows, entry.meta, layout);
  for (const paragraph of entry.paragraphs) rows.push(textParagraph(paragraph, undefined, layout));
  for (const bullet of entry.bullets) rows.push(bulletParagraph(bullet, layout));
  return rows;
}

function appendText(rows: Paragraph[], text: string | undefined, layout: DocxLayoutProfile): void {
  if (text !== undefined) rows.push(textParagraph(text, undefined, layout));
}

function textParagraph(text: string, heading: Heading | undefined, layout: DocxLayoutProfile): Paragraph {
  const rtl = isRtl(text, layout);
  const children = [new TextRun(runOptions(text, layout.font_family, rtl))];
  const direction = paragraphDirection(rtl);
  if (heading === undefined) return new Paragraph({ ...direction, children });
  return new Paragraph({ ...direction, heading, children });
}

function bulletParagraph(text: string, layout: DocxLayoutProfile): Paragraph {
  const rtl = isRtl(text, layout);
  return new Paragraph({
    ...paragraphDirection(rtl),
    numbering: { reference: BULLET_REFERENCE, level: 0 },
    children: [new TextRun(runOptions(text, layout.font_family, rtl))],
  });
}

function isRtl(text: string, layout: DocxLayoutProfile): boolean {
  return layout.rtl || containsArabic(text);
}
