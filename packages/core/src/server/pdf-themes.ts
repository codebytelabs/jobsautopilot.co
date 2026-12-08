import { rgb, type RGB } from 'pdf-lib';
import { resolveVisualTheme, type CanonicalCvDocument, type CanonicalCvExperience, type PageDensity } from '../tailoring/cv-document';
import type { SkillCategoryGroup } from '../tailoring/skill-categorizer';
import type { CvVisualTheme } from '../types/studio-v3';
import {
  drawContactSegments, drawFlushedRow, drawHangingBullet, drawRichTextLines, drawRule,
  drawTextLines, ensureSpace, normalizePdfText, wrapText,
  type ContactSegment, type PdfCursor,
} from './pdf-layout';

interface ThemeSpec {
  readonly marginX: number; readonly marginY: number; readonly nameSize: number; readonly uppercaseName: boolean;
  readonly align: 'left' | 'center'; readonly separator: string; readonly headerBar: 'none' | 'navy';
  readonly sectionRule: 'full' | 'partial'; readonly ruleThickness: number;
  readonly entryLayout: 'role_first' | 'single_line' | 'harvard_company' | 'minimalist_company';
  readonly bodySize: number; readonly lineHeight: number; readonly bulletGlyph: string; readonly bulletIndent: number;
  readonly primary: RGB; readonly muted: RGB; readonly accent: RGB; readonly rule: RGB; readonly link: RGB;
}

interface DensityAdjust {
  readonly marginScale: number; readonly fontDelta: number; readonly lineScale: number;
  readonly entryGap: number; readonly bulletGap: number;
}

const PURE_BLACK = rgb(0, 0, 0);
const CHARCOAL_40 = rgb(0.251, 0.251, 0.251);
const BLACK = rgb(0.06, 0.06, 0.08);
const CHARCOAL = rgb(0.16, 0.18, 0.2);
const SLATE_900 = rgb(0.06, 0.09, 0.14);
const SLATE_600 = rgb(0.32, 0.37, 0.44);
const NAVY = rgb(0.106, 0.212, 0.365);

const THEME_SPECS: Record<CvVisualTheme, ThemeSpec> = {
  classic_engineering: {
    marginX: 40, marginY: 40, nameSize: 20, uppercaseName: false, align: 'center', separator: ' \u00b7 ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.75, entryLayout: 'role_first', bodySize: 9.6, lineHeight: 12.6,
    bulletGlyph: '\u2022', bulletIndent: 8, primary: BLACK, muted: CHARCOAL, accent: BLACK, rule: BLACK, link: NAVY,
  },
  engineering_ats: {
    marginX: 38, marginY: 38, nameSize: 19, uppercaseName: false, align: 'center', separator: ' | ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.6, entryLayout: 'single_line', bodySize: 9.4, lineHeight: 12.0,
    bulletGlyph: '\u2022', bulletIndent: 8, primary: CHARCOAL, muted: SLATE_600, accent: CHARCOAL, rule: CHARCOAL, link: CHARCOAL,
  },
  harvard_finance: {
    marginX: 42, marginY: 38, nameSize: 16, uppercaseName: true, align: 'center', separator: ' | ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.75, entryLayout: 'harvard_company', bodySize: 9.8, lineHeight: 12.6,
    bulletGlyph: '\u25cf', bulletIndent: 13.68, primary: PURE_BLACK, muted: CHARCOAL_40, accent: CHARCOAL_40, rule: CHARCOAL_40, link: CHARCOAL_40,
  },
  modern_minimal: {
    marginX: 44, marginY: 42, nameSize: 14, uppercaseName: false, align: 'center', separator: ' | ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.75, entryLayout: 'minimalist_company', bodySize: 9.8, lineHeight: 13.8,
    bulletGlyph: '\u2022', bulletIndent: 10, primary: PURE_BLACK, muted: PURE_BLACK, accent: PURE_BLACK, rule: PURE_BLACK, link: PURE_BLACK,
  },
  executive_international: {
    marginX: 46, marginY: 44, nameSize: 21, uppercaseName: false, align: 'left', separator: ' \u00b7 ', headerBar: 'navy',
    sectionRule: 'partial', ruleThickness: 1.2, entryLayout: 'role_first', bodySize: 9.7, lineHeight: 13.0,
    bulletGlyph: '\u2022', bulletIndent: 8, primary: SLATE_900, muted: SLATE_600, accent: NAVY, rule: NAVY, link: NAVY,
  },
};

function resolveDensity(doc: CanonicalCvDocument, override?: PageDensity): DensityAdjust {
  const mode = override ?? doc.pageDensity ?? 'auto';
  if (mode === '1_page_compact') return { marginScale: 0.84, fontDelta: -0.7, lineScale: 0.88, entryGap: 1.5, bulletGap: 0 };
  if (mode === '2_page_balanced') return { marginScale: 1, fontDelta: 0, lineScale: 1.05, entryGap: 4, bulletGap: 1 };
  if (mode === 'full_unabridged') return { marginScale: 1.05, fontDelta: 0.2, lineScale: 1.12, entryGap: 5, bulletGap: 1.5 };
  const bulletCount = doc.experiences.reduce((n, e) => n + e.bullets.length, 0);
  const compactAuto = doc.paperSize === 'letter' && doc.experiences.length <= 4 && bulletCount <= 14 && !doc.certifications?.length && !doc.projects?.length;
  return compactAuto
    ? { marginScale: 0.96, fontDelta: -0.2, lineScale: 0.96, entryGap: 2.5, bulletGap: 0 }
    : { marginScale: 1, fontDelta: 0, lineScale: 1.02, entryGap: 3.5, bulletGap: 0.5 };
}

export function getThemeMargins(theme: CvVisualTheme | string, pageDensity?: PageDensity): { readonly marginX: number; readonly marginY: number } {
  const spec = THEME_SPECS[resolveVisualTheme(theme)];
  const scale = pageDensity === '1_page_compact' ? 0.84 : pageDensity === 'full_unabridged' ? 1.05 : 1;
  return { marginX: Math.round(spec.marginX * scale), marginY: Math.round(spec.marginY * scale) };
}

function buildContactSegments(doc: CanonicalCvDocument): ContactSegment[] {
  const { contact } = doc;
  const items: ContactSegment[] = [];
  if (contact.location) items.push({ text: contact.location });
  if (contact.phone) items.push({ text: contact.phone });
  if (contact.email) items.push({ text: contact.email, uri: `mailto:${contact.email}` });
  if (contact.linkedinUrl) items.push({ text: contact.linkedinUrl, uri: contact.linkedinUrl });
  if (contact.githubUrl) items.push({ text: contact.githubUrl, uri: contact.githubUrl });
  if (contact.portfolioUrl) items.push({ text: contact.portfolioUrl, uri: contact.portfolioUrl });
  return items;
}

function drawPhotoSlotBox(cursor: PdfCursor, startY: number, spec: ThemeSpec): void {
  const [boxW, boxH] = [52, 64];
  const [boxX, boxY] = [cursor.width - cursor.marginX - boxW, startY - boxH + 12];
  cursor.page.drawRectangle({ x: boxX, y: boxY, width: boxW, height: boxH, borderWidth: 0.75, borderColor: spec.accent, color: rgb(0.97, 0.98, 0.99) });
  const labelW = cursor.fonts.regular.widthOfTextAtSize('PHOTO', 7.5);
  cursor.page.drawText('PHOTO', { x: boxX + (boxW - labelW) / 2, y: boxY + boxH / 2 - 3, size: 7.5, font: cursor.fonts.regular, color: spec.muted });
}

function drawHeader(cursor: PdfCursor, doc: CanonicalCvDocument, spec: ThemeSpec): void {
  const startY = cursor.y;
  const theme = resolveVisualTheme(doc.theme);
  const hasPhoto = doc.showPhotoSlot && theme === 'executive_international';
  const maxW = cursor.width - cursor.marginX * 2 - (hasPhoto ? 64 : 0);
  if (hasPhoto) drawPhotoSlotBox(cursor, startY, spec);
  const nameText = spec.uppercaseName ? doc.contact.fullName.toUpperCase() : doc.contact.fullName;
  drawTextLines(cursor, nameText, { font: cursor.fonts.bold, size: spec.nameSize, lineHeight: spec.nameSize + 4, color: theme === 'executive_international' ? spec.accent : spec.primary, align: spec.align, maxWidth: maxW });
  if (doc.contact.headline && spec.headerBar !== 'none') {
    drawTextLines(cursor, doc.contact.headline, { font: cursor.fonts.italic, size: 9.8, lineHeight: 13, color: spec.muted, align: spec.align, maxWidth: maxW });
  }
  drawContactSegments(cursor, buildContactSegments(doc), {
    font: cursor.fonts.regular, size: 8.9, lineHeight: 12.2, align: spec.align,
    separator: spec.separator, textColor: spec.primary, linkColor: spec.link, sepColor: spec.muted, maxWidth: maxW,
  });
  if (hasPhoto) cursor.y = Math.min(cursor.y, startY - 58);
  if (spec.headerBar === 'navy') drawRule(cursor, cursor.marginX, cursor.width - cursor.marginX, 4, 0.9, spec.accent);
  if (doc.complianceItems?.length) {
    cursor.y -= 5;
    drawTextLines(cursor, doc.complianceItems.join('  |  '), { font: cursor.fonts.italic, size: 8.5, lineHeight: 11.2, color: spec.muted, align: spec.align });
  }
  cursor.y -= 3;
}

function drawSectionHeading(cursor: PdfCursor, title: string, spec: ThemeSpec): void {
  cursor.y -= 5;
  ensureSpace(cursor, 48);
  const label = normalizePdfText(title.toUpperCase(), cursor.fonts.bold, cursor.fonts.hasCustomFont);
  drawTextLines(cursor, label, { font: cursor.fonts.bold, size: 10.2, lineHeight: 13.5, color: spec.accent });
  const endX = spec.sectionRule === 'partial' ? cursor.marginX + (cursor.width - cursor.marginX * 2) * 0.42 : cursor.width - cursor.marginX;
  drawRule(cursor, cursor.marginX, endX, 10, spec.ruleThickness, spec.rule);
  cursor.y -= 2;
}

function drawEntryHeader(cursor: PdfCursor, exp: CanonicalCvExperience, spec: ThemeSpec, lineHeight: number): void {
  ensureSpace(cursor, Math.max(44, lineHeight * 3 + 4));
  if (spec.entryLayout === 'harvard_company') {
    drawFlushedRow(cursor, { text: exp.company.toUpperCase(), font: cursor.fonts.bold, size: 9.9, color: spec.primary }, { text: exp.location, font: cursor.fonts.regular, size: 9.2, color: spec.primary }, lineHeight);
    drawFlushedRow(cursor, { text: exp.roleTitle, font: cursor.fonts.regular, size: 9.6, color: spec.primary }, { text: exp.period, font: cursor.fonts.regular, size: 9.2, color: spec.primary }, lineHeight - 0.3);
    return;
  }
  if (spec.entryLayout === 'minimalist_company') {
    drawFlushedRow(cursor, { text: exp.company, font: cursor.fonts.bold, size: 10, color: spec.primary }, { text: [exp.location, exp.period].filter(Boolean).join('  |  '), font: cursor.fonts.regular, size: 9.1, color: spec.primary }, lineHeight);
    drawTextLines(cursor, exp.roleTitle, { font: cursor.fonts.italic, size: 9.5, lineHeight: lineHeight - 0.5, color: spec.primary });
    return;
  }
  if (spec.entryLayout === 'single_line') {
    const suffix = exp.location ? `, ${exp.company} \u2013 ${exp.location}` : `, ${exp.company}`;
    const [rTxt, sTxt, pTxt] = [exp.roleTitle, suffix, exp.period].map((t) => normalizePdfText(t, cursor.fonts.regular, cursor.fonts.hasCustomFont));
    const [rW, sW, pW] = [cursor.fonts.bold.widthOfTextAtSize(rTxt!, 9.8), cursor.fonts.italic.widthOfTextAtSize(sTxt!, 9.3), cursor.fonts.regular.widthOfTextAtSize(pTxt!, 9.2)];
    if (rW + sW + pW + 14 <= cursor.width - cursor.marginX * 2) {
      cursor.page.drawText(rTxt!, { x: cursor.marginX, y: cursor.y, size: 9.8, font: cursor.fonts.bold, color: spec.primary });
      cursor.page.drawText(sTxt!, { x: cursor.marginX + rW, y: cursor.y, size: 9.3, font: cursor.fonts.italic, color: spec.muted });
      cursor.page.drawText(pTxt!, { x: cursor.width - cursor.marginX - pW, y: cursor.y, size: 9.2, font: cursor.fonts.regular, color: spec.muted });
      cursor.y -= lineHeight;
      return;
    }
  }
  drawFlushedRow(cursor, { text: exp.roleTitle, font: cursor.fonts.bold, size: 10, color: spec.primary }, { text: exp.period, font: cursor.fonts.bold, size: 9.3, color: spec.muted }, lineHeight);
  const sub = exp.location && spec.headerBar !== 'none' ? `${exp.company} \u00b7 ${exp.location}` : exp.company;
  drawFlushedRow(cursor, { text: sub, font: cursor.fonts.italic, size: 9.4, color: spec.muted }, { text: spec.headerBar === 'none' ? exp.location : '', font: cursor.fonts.italic, size: 9.2, color: spec.muted }, lineHeight - 0.5);
}

function drawSkillGroup(cursor: PdfCursor, group: SkillCategoryGroup, spec: ThemeSpec, bodySize: number, lineHeight: number): void {
  const prefix = `${normalizePdfText(group.category, cursor.fonts.bold, cursor.fonts.hasCustomFont)}: `;
  const prefixW = cursor.fonts.bold.widthOfTextAtSize(prefix, bodySize);
  const fullW = cursor.width - cursor.marginX * 2;
  const lines = wrapText(group.skills.join(', '), cursor.fonts.regular, bodySize, Math.max(60, fullW - prefixW), cursor.fonts.hasCustomFont);
  if (lines.length === 0) return;
  ensureSpace(cursor, lineHeight);
  cursor.page.drawText(prefix, { x: cursor.marginX, y: cursor.y, size: bodySize, font: cursor.fonts.bold, color: spec.primary });
  cursor.page.drawText(lines[0] ?? '', { x: cursor.marginX + prefixW, y: cursor.y, size: bodySize, font: cursor.fonts.regular, color: spec.primary });
  cursor.y -= lineHeight;
  for (const rest of wrapText(lines.slice(1).join(' '), cursor.fonts.regular, bodySize, fullW - 12, cursor.fonts.hasCustomFont)) {
    ensureSpace(cursor, lineHeight);
    cursor.page.drawText(rest, { x: cursor.marginX + 12, y: cursor.y, size: bodySize, font: cursor.fonts.regular, color: spec.primary });
    cursor.y -= lineHeight;
  }
}

function drawEducationSection(cursor: PdfCursor, doc: CanonicalCvDocument, spec: ThemeSpec, bodySize: number, lineHeight: number): void {
  if (!doc.educationEntries?.length && !doc.education) return;
  drawSectionHeading(cursor, 'Education', spec);
  if (!doc.educationEntries?.length) { drawRichTextLines(cursor, doc.education, { size: bodySize, lineHeight, color: spec.primary }); return; }
  for (const edu of doc.educationEntries) {
    ensureSpace(cursor, 34);
    const inst = spec.entryLayout === 'harvard_company' ? edu.institution.toUpperCase() : edu.institution;
    const deg = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ');
    const dates = edu.period || [edu.startDate, edu.endDate].filter(Boolean).join(' \u2013 ');
    drawFlushedRow(cursor, { text: inst || deg, font: cursor.fonts.bold, size: bodySize + 0.2, color: spec.primary }, { text: edu.location ?? '', font: cursor.fonts.regular, size: bodySize - 0.5, color: spec.muted }, lineHeight);
    if (deg && inst) drawFlushedRow(cursor, { text: deg, font: spec.entryLayout === 'minimalist_company' ? cursor.fonts.italic : cursor.fonts.regular, size: bodySize, color: spec.primary }, { text: dates, font: cursor.fonts.regular, size: bodySize - 0.5, color: spec.muted }, lineHeight);
    for (const h of edu.highlights ?? []) drawHangingBullet(cursor, h, { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary, bulletGlyph: spec.bulletGlyph, bulletIndent: spec.bulletIndent });
  }
}

function drawOptionalSections(cursor: PdfCursor, doc: CanonicalCvDocument, spec: ThemeSpec, bodySize: number, lineHeight: number): void {
  const bOpts = { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary, bulletGlyph: spec.bulletGlyph, bulletIndent: spec.bulletIndent };
  if (doc.certifications?.length) {
    drawSectionHeading(cursor, 'Certifications', spec);
    for (const c of doc.certifications) drawHangingBullet(cursor, `**${c.name}**${c.issuer ? ` \u2014 ${c.issuer}` : ''}${c.date ? ` (${c.date})` : ''}`, bOpts);
  }
  if (doc.projects?.length) {
    drawSectionHeading(cursor, 'Projects', spec);
    for (const p of doc.projects) {
      ensureSpace(cursor, 32);
      drawFlushedRow(cursor, { text: p.name, font: cursor.fonts.bold, size: bodySize, color: spec.primary }, { text: p.date ?? '', font: cursor.fonts.regular, size: bodySize - 0.5, color: spec.muted }, lineHeight);
      for (const h of p.highlights) drawHangingBullet(cursor, h, bOpts);
    }
  }
  if (doc.awards?.length) { drawSectionHeading(cursor, 'Awards', spec); for (const a of doc.awards) drawHangingBullet(cursor, `**${a.title}**${a.issuer ? ` \u2014 ${a.issuer}` : ''}`, bOpts); }
  if (doc.publications?.length) { drawSectionHeading(cursor, 'Publications', spec); for (const p of doc.publications) drawHangingBullet(cursor, `**${p.title}**${p.venue ? `, ${p.venue}` : ''}`, bOpts); }
  for (const custom of doc.customSections ?? []) {
    if (!custom.items.length) continue;
    drawSectionHeading(cursor, custom.title, spec);
    for (const i of custom.items) drawHangingBullet(cursor, i.heading ? `**${i.heading}**: ${i.text}` : i.text, bOpts);
  }
}

function drawExperienceList(cursor: PdfCursor, doc: CanonicalCvDocument, spec: ThemeSpec, heading: string, bodySize: number, lineHeight: number, density: DensityAdjust): void {
  if (!doc.experiences?.length) return;
  drawSectionHeading(cursor, heading, spec);
  for (const exp of doc.experiences) {
    drawEntryHeader(cursor, exp, spec, lineHeight);
    for (const bullet of exp.bullets ?? []) {
      drawHangingBullet(cursor, bullet, { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary, bulletGlyph: spec.bulletGlyph, bulletIndent: spec.bulletIndent });
      cursor.y -= density.bulletGap;
    }
    cursor.y -= density.entryGap;
  }
}

export function renderCanonicalDocument(cursor: PdfCursor, doc: CanonicalCvDocument, pageDensity?: PageDensity): void {
  const theme = resolveVisualTheme(doc.theme);
  const spec = THEME_SPECS[theme];
  const density = resolveDensity(doc, pageDensity);
  const bodySize = Number((spec.bodySize + density.fontDelta).toFixed(2));
  const lineHeight = Number((spec.lineHeight * density.lineScale).toFixed(2));
  drawHeader(cursor, doc, spec);
  if (doc.summary) { drawSectionHeading(cursor, theme === 'harvard_finance' ? 'Summary' : doc.summaryHeading, spec); drawRichTextLines(cursor, doc.summary, { size: bodySize, lineHeight, color: spec.primary }); }
  const drawSkills = (heading: string): void => { if (doc.skillGroups?.length) { drawSectionHeading(cursor, heading, spec); for (const g of doc.skillGroups) drawSkillGroup(cursor, g, spec, bodySize, lineHeight); } };
  if (theme === 'harvard_finance') {
    drawExperienceList(cursor, doc, spec, 'Work Experience', bodySize, lineHeight, density);
    drawEducationSection(cursor, doc, spec, bodySize, lineHeight);
    drawOptionalSections(cursor, doc, spec, bodySize, lineHeight);
    if (doc.languages?.length) { drawSectionHeading(cursor, 'Languages', spec); drawTextLines(cursor, doc.languages.join(' \u00b7 '), { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary }); }
    drawSkills('Skills');
  } else {
    if (doc.skillsPosition === 'top') { drawSkills('Core Technical Skills'); drawExperienceList(cursor, doc, spec, 'Experience', bodySize, lineHeight, density); }
    else { drawExperienceList(cursor, doc, spec, 'Experience', bodySize, lineHeight, density); drawSkills('Core Technical Skills'); }
    drawEducationSection(cursor, doc, spec, bodySize, lineHeight);
    drawOptionalSections(cursor, doc, spec, bodySize, lineHeight);
    if (doc.languages?.length) { drawSectionHeading(cursor, 'Languages', spec); drawTextLines(cursor, doc.languages.join(' \u00b7 '), { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary }); }
  }
  if (doc.refereesText) { drawSectionHeading(cursor, 'Referees', spec); drawTextLines(cursor, doc.refereesText, { font: cursor.fonts.regular, size: bodySize, lineHeight, color: spec.primary }); }
}