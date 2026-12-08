import { rgb, type RGB } from 'pdf-lib';
import type { CanonicalCvDocument, CanonicalCvExperience } from '../tailoring/cv-document';
import type { SkillCategoryGroup } from '../tailoring/skill-categorizer';
import type { CvVisualTheme } from '../types/studio-v3';
import {
  drawContactSegments, drawFlushedRow, drawHangingBullet, drawRule,
  drawTextLines, ensureSpace, sanitizeWinAnsi, wrapText,
  type ContactSegment, type PdfCursor,
} from './pdf-layout';

interface ThemeSpec {
  readonly marginX: number;
  readonly marginY: number;
  readonly nameSize: number;
  readonly align: 'left' | 'center';
  readonly separator: string;
  readonly headerBar: 'none' | 'cobalt' | 'navy';
  readonly sectionRule: 'full' | 'flanked' | 'partial';
  readonly ruleThickness: number;
  readonly entryLayout: 'role_first' | 'single_line' | 'company_first';
  readonly bodySize: number;
  readonly lineHeight: number;
  readonly primary: RGB;
  readonly muted: RGB;
  readonly accent: RGB;
  readonly rule: RGB;
  readonly link: RGB;
}

const BLACK = rgb(0.06, 0.06, 0.08);
const CHARCOAL = rgb(0.16, 0.18, 0.2);
const SLATE_900 = rgb(0.06, 0.09, 0.14);
const SLATE_600 = rgb(0.32, 0.37, 0.44);
const SLATE_200 = rgb(0.83, 0.86, 0.91);
const COBALT = rgb(0.145, 0.388, 0.922);
const NAVY = rgb(0.106, 0.212, 0.365);

const THEME_SPECS: Record<CvVisualTheme, ThemeSpec> = {
  classic_engineering: {
    marginX: 40, marginY: 40, nameSize: 21, align: 'center', separator: ' \u00b7 ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.75, entryLayout: 'role_first', bodySize: 9.6, lineHeight: 12.6,
    primary: BLACK, muted: CHARCOAL, accent: BLACK, rule: BLACK, link: NAVY,
  },
  engineering_ats: {
    marginX: 40, marginY: 38, nameSize: 20, align: 'center', separator: ' | ', headerBar: 'none',
    sectionRule: 'full', ruleThickness: 0.6, entryLayout: 'single_line', bodySize: 9.4, lineHeight: 12.0,
    primary: CHARCOAL, muted: SLATE_600, accent: CHARCOAL, rule: CHARCOAL, link: CHARCOAL,
  },
  harvard_finance: {
    marginX: 43, marginY: 43, nameSize: 21, align: 'center', separator: ' \u00b7 ', headerBar: 'none',
    sectionRule: 'flanked', ruleThickness: 0.6, entryLayout: 'company_first', bodySize: 9.6, lineHeight: 12.6,
    primary: BLACK, muted: CHARCOAL, accent: BLACK, rule: SLATE_600, link: BLACK,
  },
  modern_minimal: {
    marginX: 47, marginY: 46, nameSize: 21, align: 'left', separator: ' \u00b7 ', headerBar: 'cobalt',
    sectionRule: 'full', ruleThickness: 0.5, entryLayout: 'role_first', bodySize: 9.6, lineHeight: 13.0,
    primary: SLATE_900, muted: SLATE_600, accent: COBALT, rule: SLATE_200, link: COBALT,
  },
  executive_international: {
    marginX: 47, marginY: 46, nameSize: 22, align: 'left', separator: ' \u00b7 ', headerBar: 'navy',
    sectionRule: 'partial', ruleThickness: 1.2, entryLayout: 'role_first', bodySize: 9.7, lineHeight: 13.0,
    primary: SLATE_900, muted: SLATE_600, accent: NAVY, rule: NAVY, link: NAVY,
  },
};

export function getThemeMargins(theme: CvVisualTheme): { readonly marginX: number; readonly marginY: number } {
  const spec = THEME_SPECS[theme];
  return { marginX: spec.marginX, marginY: spec.marginY };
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
  const hasPhoto = doc.showPhotoSlot && doc.theme === 'executive_international';
  const maxW = cursor.width - cursor.marginX * 2 - (hasPhoto ? 64 : 0);
  if (hasPhoto) drawPhotoSlotBox(cursor, startY, spec);
  const nameColor = doc.theme === 'executive_international' ? spec.accent : spec.primary;
  drawTextLines(cursor, doc.contact.fullName, { font: cursor.fonts.bold, size: spec.nameSize, lineHeight: spec.nameSize + 4, color: nameColor, align: spec.align, maxWidth: maxW });
  if (doc.contact.headline && spec.headerBar !== 'none') {
    drawTextLines(cursor, doc.contact.headline, { font: cursor.fonts.italic, size: 9.8, lineHeight: 13, color: spec.muted, align: spec.align, maxWidth: maxW });
  }
  drawContactSegments(cursor, buildContactSegments(doc), {
    font: cursor.fonts.regular, size: 8.9, lineHeight: 12.5, align: spec.align,
    separator: spec.separator, textColor: spec.primary, linkColor: spec.link, sepColor: spec.muted, maxWidth: maxW,
  });
  if (hasPhoto) cursor.y = Math.min(cursor.y, startY - 58);
  if (spec.headerBar === 'cobalt') drawRule(cursor, cursor.marginX, cursor.width - cursor.marginX, 4, 2, spec.accent);
  if (spec.headerBar === 'navy') drawRule(cursor, cursor.marginX, cursor.width - cursor.marginX, 4, 0.9, spec.accent);
  if (doc.complianceItems.length > 0) {
    cursor.y -= 7;
    drawTextLines(cursor, doc.complianceItems.join('  |  '), { font: cursor.fonts.italic, size: 8.6, lineHeight: 11.5, color: spec.muted, align: spec.align });
  }
  cursor.y -= 4;
}

function drawSectionHeading(cursor: PdfCursor, title: string, spec: ThemeSpec): void {
  cursor.y -= 5;
  ensureSpace(cursor, 26);
  const label = sanitizeWinAnsi(title.toUpperCase());
  const headingColor = spec.headerBar === 'none' ? spec.primary : spec.accent;
  if (spec.sectionRule === 'flanked') {
    const titleW = cursor.fonts.bold.widthOfTextAtSize(label, 10.5);
    const textX = (cursor.width - titleW) / 2;
    if (textX - 8 > cursor.marginX) drawRule(cursor, cursor.marginX, textX - 8, 3.5, spec.ruleThickness, spec.rule);
    cursor.page.drawText(label, { x: textX, y: cursor.y, size: 10.5, font: cursor.fonts.bold, color: headingColor });
    const rightStart = textX + titleW + 8;
    if (cursor.width - cursor.marginX > rightStart) drawRule(cursor, rightStart, cursor.width - cursor.marginX, 3.5, spec.ruleThickness, spec.rule);
    cursor.y -= 14;
    return;
  }
  drawTextLines(cursor, label, { font: cursor.fonts.bold, size: 10.2, lineHeight: 13.5, color: headingColor });
  const endX = spec.sectionRule === 'partial' ? cursor.marginX + (cursor.width - cursor.marginX * 2) * 0.42 : cursor.width - cursor.marginX;
  drawRule(cursor, cursor.marginX, endX, 10, spec.ruleThickness, spec.rule);
  cursor.y -= 2;
}

function drawEntryHeader(cursor: PdfCursor, exp: CanonicalCvExperience, spec: ThemeSpec): void {
  ensureSpace(cursor, 24);
  if (spec.entryLayout === 'company_first') {
    drawFlushedRow(cursor, { text: exp.company, font: cursor.fonts.bold, size: 10, color: spec.primary }, { text: exp.location, font: cursor.fonts.italic, size: 9.3, color: spec.muted }, 12.8);
    drawFlushedRow(cursor, { text: exp.roleTitle, font: cursor.fonts.italic, size: 9.7, color: spec.primary }, { text: exp.period, font: cursor.fonts.regular, size: 9.3, color: spec.muted }, 12.6);
    return;
  }
  if (spec.entryLayout === 'single_line') {
    const suffix = exp.location ? `, ${exp.company} \u2013 ${exp.location}` : `, ${exp.company}`;
    const roleW = cursor.fonts.bold.widthOfTextAtSize(sanitizeWinAnsi(exp.roleTitle), 9.8);
    const sufW = cursor.fonts.italic.widthOfTextAtSize(sanitizeWinAnsi(suffix), 9.3);
    const perW = cursor.fonts.regular.widthOfTextAtSize(sanitizeWinAnsi(exp.period), 9.2);
    if (roleW + sufW + perW + 14 <= cursor.width - cursor.marginX * 2) {
      ensureSpace(cursor, 13);
      const y = cursor.y;
      cursor.page.drawText(sanitizeWinAnsi(exp.roleTitle), { x: cursor.marginX, y, size: 9.8, font: cursor.fonts.bold, color: spec.primary });
      cursor.page.drawText(sanitizeWinAnsi(suffix), { x: cursor.marginX + roleW, y, size: 9.3, font: cursor.fonts.italic, color: spec.muted });
      cursor.page.drawText(sanitizeWinAnsi(exp.period), { x: cursor.width - cursor.marginX - perW, y, size: 9.2, font: cursor.fonts.regular, color: spec.muted });
      cursor.y -= 13;
      return;
    }
  }
  drawFlushedRow(cursor, { text: exp.roleTitle, font: cursor.fonts.bold, size: 10, color: spec.primary }, { text: exp.period, font: cursor.fonts.bold, size: 9.3, color: spec.muted }, 12.8);
  const sub = exp.location && spec.headerBar !== 'none' ? `${exp.company} \u00b7 ${exp.location}` : exp.company;
  const subRight = spec.headerBar === 'none' ? exp.location : '';
  drawFlushedRow(cursor, { text: sub, font: cursor.fonts.italic, size: 9.4, color: spec.muted }, { text: subRight, font: cursor.fonts.italic, size: 9.2, color: spec.muted }, 12.2);
}

function drawSkillGroup(cursor: PdfCursor, group: SkillCategoryGroup, spec: ThemeSpec): void {
  const prefix = `${sanitizeWinAnsi(group.category)}: `;
  const prefixW = cursor.fonts.bold.widthOfTextAtSize(prefix, spec.bodySize);
  const fullW = cursor.width - cursor.marginX * 2;
  const firstMax = Math.max(60, fullW - prefixW);
  const itemsText = sanitizeWinAnsi(group.skills.join(', '));
  const lines = wrapText(itemsText, cursor.fonts.regular, spec.bodySize, firstMax);
  if (lines.length === 0) return;
  ensureSpace(cursor, spec.lineHeight);
  cursor.page.drawText(prefix, { x: cursor.marginX, y: cursor.y, size: spec.bodySize, font: cursor.fonts.bold, color: spec.primary });
  cursor.page.drawText(lines[0] ?? '', { x: cursor.marginX + prefixW, y: cursor.y, size: spec.bodySize, font: cursor.fonts.regular, color: spec.primary });
  cursor.y -= spec.lineHeight;
  for (const rest of wrapText(lines.slice(1).join(' '), cursor.fonts.regular, spec.bodySize, fullW - 12)) {
    ensureSpace(cursor, spec.lineHeight);
    cursor.page.drawText(rest, { x: cursor.marginX + 12, y: cursor.y, size: spec.bodySize, font: cursor.fonts.regular, color: spec.primary });
    cursor.y -= spec.lineHeight;
  }
}

export function renderCanonicalDocument(cursor: PdfCursor, doc: CanonicalCvDocument): void {
  const spec = THEME_SPECS[doc.theme];
  drawHeader(cursor, doc, spec);
  if (doc.summary) {
    drawSectionHeading(cursor, doc.summaryHeading, spec);
    drawTextLines(cursor, doc.summary, { font: cursor.fonts.regular, size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
  }
  const renderSkills = (): void => {
    if (doc.skillGroups.length === 0) return;
    drawSectionHeading(cursor, 'Core Technical Skills', spec);
    for (const group of doc.skillGroups) drawSkillGroup(cursor, group, spec);
  };
  const renderExperience = (): void => {
    if (doc.experiences.length === 0) return;
    drawSectionHeading(cursor, 'Experience', spec);
    for (const exp of doc.experiences) {
      drawEntryHeader(cursor, exp, spec);
      for (const bullet of exp.bullets) drawHangingBullet(cursor, bullet, { font: cursor.fonts.regular, size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
      cursor.y -= 3;
    }
  };
  if (doc.skillsPosition === 'top') { renderSkills(); renderExperience(); } else { renderExperience(); renderSkills(); }
  if (doc.education) {
    drawSectionHeading(cursor, 'Education', spec);
    drawTextLines(cursor, doc.education, { font: cursor.fonts.regular, size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
  }
  if (doc.refereesText) {
    drawSectionHeading(cursor, 'Referees', spec);
    drawTextLines(cursor, doc.refereesText, { font: cursor.fonts.regular, size: spec.bodySize, lineHeight: spec.lineHeight, color: spec.primary });
  }
}
