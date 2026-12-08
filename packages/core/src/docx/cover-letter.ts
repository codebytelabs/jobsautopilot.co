import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TextRun,
  UnderlineType,
  type ParagraphChild,
} from 'docx';
import { resolveVisualTheme } from '../tailoring/cv-document';
import type { CountryPackId } from '../types/common';
import type { CvVisualTheme } from '../types/studio-v3';
import { containsArabic, paragraphDirection, runOptions } from './rtl-helpers';
import {
  applyLayoutOverrides,
  collectContactTokens,
  documentStyles,
  headerAccentBorder,
  loadDocxLayout,
  sectionBottomBorder,
  type DocxLayoutProfile,
} from './styles';
import { resolveDocxFont, resolveDocxThemeProfile, type DocxThemeProfile } from './theme-profiles';

export interface CoverLetterDocxInput {
  readonly candidateName: string;
  readonly headline?: string | undefined;
  readonly contactLine?: string | undefined;
  readonly email?: string | undefined;
  readonly phone?: string | undefined;
  readonly location?: string | undefined;
  readonly linkedinUrl?: string | undefined;
  readonly githubUrl?: string | undefined;
  readonly portfolioUrl?: string | undefined;
  readonly company: string;
  readonly roleTitle?: string | undefined;
  readonly dateLabel?: string | undefined;
  readonly subjectLine?: string | undefined;
  readonly body: string;
  readonly theme?: CvVisualTheme | string | undefined;
  readonly paperSize?: 'letter' | 'A4' | 'a4' | undefined;
  readonly countryPack?: CountryPackId | undefined;
  readonly rtl?: boolean | undefined;
}

interface CoverDocxCtx {
  readonly layout: DocxLayoutProfile;
  readonly profile: DocxThemeProfile;
  readonly font: string;
}

function isRtl(text: string, layout: DocxLayoutProfile): boolean {
  return layout.rtl || containsArabic(text);
}

function buildContactChildren(input: CoverLetterDocxInput, ctx: CoverDocxCtx, rtl: boolean): ParagraphChild[] {
  const combinedLocation = [input.location, input.contactLine].filter(Boolean).join(' \u00b7 ');
  const tokens = collectContactTokens({
    location: combinedLocation,
    email: input.email,
    phone: input.phone,
    linkedinUrl: input.linkedinUrl,
    githubUrl: input.githubUrl,
    portfolioUrl: input.portfolioUrl,
  });
  const out: ParagraphChild[] = [];
  tokens.forEach((tok, idx) => {
    if (idx > 0) {
      out.push(new TextRun({ text: ctx.profile.contactSeparator, font: ctx.font, size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
    }
    if (tok.href) {
      out.push(new ExternalHyperlink({
        link: tok.href,
        children: [new TextRun({ text: tok.label, font: ctx.font, size: ctx.profile.contactSizeHp, color: ctx.profile.linkColor, underline: { type: UnderlineType.SINGLE } })],
      }));
    } else {
      out.push(new TextRun({ ...runOptions(tok.label, ctx.font, rtl), size: ctx.profile.contactSizeHp, color: ctx.profile.contactMutedColor }));
    }
  });
  return out;
}

function buildHeaderParagraphs(input: CoverLetterDocxInput, ctx: CoverDocxCtx): Paragraph[] {
  const rtl = isRtl(input.candidateName, ctx.layout);
  const align = rtl ? AlignmentType.RIGHT : ctx.profile.nameCentered ? AlignmentType.CENTER : AlignmentType.START;
  const displayName = ctx.profile.uppercaseName ? input.candidateName.toUpperCase() : input.candidateName;
  const rows: Paragraph[] = [
    new Paragraph({
      style: 'CvCandidateName',
      alignment: align,
      spacing: { before: 0, after: 40 },
      ...(rtl ? { bidirectional: true } : {}),
      children: [new TextRun({ ...runOptions(displayName, ctx.font, rtl), size: ctx.profile.nameSizeHp, bold: true, color: ctx.profile.nameColor })],
    }),
  ];
  if (input.headline && !ctx.profile.nameCentered) {
    rows.push(new Paragraph({
      alignment: align,
      spacing: { after: 40 },
      children: [new TextRun({ ...runOptions(input.headline, ctx.font, rtl), size: ctx.profile.entrySizeHp, color: ctx.profile.contactMutedColor })],
    }));
  }
  const border = headerAccentBorder(ctx.profile) ?? sectionBottomBorder(ctx.profile);
  const contactChildren = buildContactChildren(input, ctx, rtl);
  rows.push(new Paragraph({
    alignment: align,
    border,
    spacing: { after: 200 },
    ...(rtl ? { bidirectional: true } : {}),
    children: contactChildren.length > 0 ? contactChildren : [new TextRun({ text: ' ', font: ctx.font, size: 8 })],
  }));
  return rows;
}

function formatDefaultDate(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
}

function buildMetaParagraphs(input: CoverLetterDocxInput, ctx: CoverDocxCtx): Paragraph[] {
  const dateLabel = input.dateLabel?.trim() || formatDefaultDate();
  const recipient = input.roleTitle?.trim()
    ? `${input.company} \u2014 ${input.roleTitle.trim()} Hiring Team`
    : `${input.company} Hiring Team`;
  const rows: Paragraph[] = [
    new Paragraph({
      ...paragraphDirection(ctx.layout.rtl),
      spacing: { after: 80, line: ctx.profile.lineSpacingTwips },
      children: [new TextRun({ ...runOptions(dateLabel, ctx.font, ctx.layout.rtl), size: ctx.profile.subtitleSizeHp, color: ctx.profile.contactMutedColor })],
    }),
    new Paragraph({
      ...paragraphDirection(isRtl(recipient, ctx.layout)),
      spacing: { after: 80, line: ctx.profile.lineSpacingTwips },
      children: [new TextRun({ ...runOptions(recipient, ctx.font, isRtl(recipient, ctx.layout)), bold: true, size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor })],
    }),
  ];
  if (input.subjectLine?.trim()) {
    const subj = input.subjectLine.trim();
    const rtl = isRtl(subj, ctx.layout);
    rows.push(new Paragraph({
      ...paragraphDirection(rtl),
      spacing: { after: 160, line: ctx.profile.lineSpacingTwips },
      children: [
        new TextRun({ ...runOptions('Re: ', ctx.font, rtl), bold: true, size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }),
        new TextRun({ ...runOptions(subj, ctx.font, rtl), size: ctx.profile.bodySizeHp, color: ctx.profile.bodyColor }),
      ],
    }));
  }
  return rows;
}

function buildRichRuns(text: string, ctx: CoverDocxCtx, rtl: boolean): TextRun[] {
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

function buildBodyParagraphs(body: string, ctx: CoverDocxCtx): Paragraph[] {
  const blocks = body.trim().split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter(Boolean);
  const out: Paragraph[] = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    lines.forEach((line, idx) => {
      const rtl = isRtl(line, ctx.layout);
      const isLastLine = idx === lines.length - 1;
      out.push(new Paragraph({
        ...paragraphDirection(rtl),
        spacing: { after: isLastLine ? 140 : 40, line: ctx.profile.lineSpacingTwips },
        children: buildRichRuns(line, ctx, rtl),
      }));
    });
  }
  return out;
}

/** Generates a matched-typography OOXML Cover Letter .docx buffer sharing the CV theme and page geometry. */
export async function generateCoverLetterDocxBuffer(input: CoverLetterDocxInput): Promise<Buffer> {
  const theme = resolveVisualTheme(input.theme);
  const packId = input.countryPack ?? (input.paperSize === 'A4' || input.paperSize === 'a4' ? 'uk' : 'us');
  const layout = applyLayoutOverrides(loadDocxLayout(packId), input.paperSize, input.rtl);
  const profile = resolveDocxThemeProfile(theme);
  const ctx: CoverDocxCtx = { layout, profile, font: resolveDocxFont(profile, layout) };
  const doc = new Document({
    title: `${input.candidateName} - ${input.company} Cover Letter`,
    styles: documentStyles(ctx.font, ctx.profile),
    sections: [{
      properties: {
        page: {
          size: { width: ctx.layout.page_width_twips, height: ctx.layout.page_height_twips },
          margin: { top: ctx.profile.marginTopTwips, right: ctx.profile.marginRightTwips, bottom: ctx.profile.marginBottomTwips, left: ctx.profile.marginLeftTwips },
        },
      },
      children: [...buildHeaderParagraphs(input, ctx), ...buildMetaParagraphs(input, ctx), ...buildBodyParagraphs(input.body, ctx)],
    }],
  });
  return Packer.toBuffer(doc);
}
