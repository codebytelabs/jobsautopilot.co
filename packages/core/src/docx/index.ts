export const DOCX_GENERATOR_VERSION = '2.0.0' as const;

export {
  DocxContactSchema,
  DocxEntrySchema,
  DocxResumePayloadSchema,
  DocxSectionSchema,
  generateDocxBase64,
  generateDocxBuffer,
} from './generator';
export type { DocxContact, DocxEntry, DocxResumePayload, DocxSection } from './generator';
export { A4_HEIGHT_TWIPS, A4_WIDTH_TWIPS, LETTER_HEIGHT_TWIPS, LETTER_WIDTH_TWIPS, loadDocxLayout } from './styles';
export type { DocxLayoutProfile } from './styles';
export { generateCoverLetterDocxBuffer, type CoverLetterDocxInput } from './cover-letter';
