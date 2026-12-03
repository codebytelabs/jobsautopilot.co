import { AlignmentType, type IRunOptions } from 'docx';

const ARABIC_SCRIPT = /\p{Script=Arabic}/u;

export type ParagraphDirection = {
  readonly bidirectional?: true;
  readonly alignment?: (typeof AlignmentType)['RIGHT'];
};

export function containsArabic(text: string): boolean {
  return ARABIC_SCRIPT.test(text);
}

export function paragraphDirection(rtl: boolean): ParagraphDirection {
  if (!rtl) return {};
  return { bidirectional: true, alignment: AlignmentType.RIGHT };
}

export function runOptions(text: string, font: string, rtl: boolean): IRunOptions {
  if (!rtl) return { text, font };
  return {
    text,
    font: { ascii: font, hAnsi: font, cs: font },
    rightToLeft: true,
    language: { value: 'ar-SA', bidirectional: 'ar-SA' },
  };
}
