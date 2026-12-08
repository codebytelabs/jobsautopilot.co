import type { CvVisualTheme } from '../types/studio-v3';
import type { CanonicalCvDocument, CanonicalCvExperience } from './cv-document';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

interface PrintThemeProfile {
  readonly fontFamily: string;
  readonly margin: string;
  readonly baseFontPt: number;
  readonly lineHeight: number;
  readonly headerAlign: 'center' | 'start';
  readonly accentColor: string;
  readonly headerBorder: string;
  readonly ruleMode: 'full' | 'flanked' | 'accent-bar' | 'partial';
  readonly companyFirst: boolean;
}

const PRINT_THEMES: Record<CvVisualTheme, PrintThemeProfile> = {
  classic_engineering: {
    fontFamily: 'Georgia, "Newsreader", "Times New Roman", serif',
    margin: '0.55in', baseFontPt: 10, lineHeight: 1.24, headerAlign: 'center',
    accentColor: '#111827', headerBorder: '1.5px solid #111827', ruleMode: 'full', companyFirst: false,
  },
  engineering_ats: {
    fontFamily: 'Charter, Georgia, "Times New Roman", serif',
    margin: '0.55in', baseFontPt: 9.6, lineHeight: 1.18, headerAlign: 'center',
    accentColor: '#09090b', headerBorder: '1px solid #09090b', ruleMode: 'full', companyFirst: false,
  },
  harvard_finance: {
    fontFamily: '"Times New Roman", Garamond, Georgia, serif',
    margin: '0.6in', baseFontPt: 10, lineHeight: 1.24, headerAlign: 'center',
    accentColor: '#111827', headerBorder: '1px solid #111827', ruleMode: 'flanked', companyFirst: true,
  },
  modern_minimal: {
    fontFamily: '"Inter", "Source Sans 3", system-ui, -apple-system, sans-serif',
    margin: '0.65in', baseFontPt: 9.8, lineHeight: 1.28, headerAlign: 'start',
    accentColor: '#2563eb', headerBorder: '2px solid #2563eb', ruleMode: 'accent-bar', companyFirst: false,
  },
  executive_international: {
    fontFamily: '"Source Sans 3", "Helvetica Neue", system-ui, -apple-system, sans-serif',
    margin: '0.65in', baseFontPt: 10, lineHeight: 1.28, headerAlign: 'start',
    accentColor: '#1b365d', headerBorder: '1.5px solid #1b365d', ruleMode: 'partial', companyFirst: false,
  },
};

/** Escapes HTML special characters so user content cannot inject markup or scripts. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function safeHref(raw: string, scheme: 'http' | 'mailto'): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (scheme === 'mailto') {
    if (/^[a-z]+:/i.test(trimmed)) return null;
    return `mailto:${escapeHtml(trimmed)}`;
  }
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) return null;
  const normalized = hasScheme ? trimmed : `https://${trimmed}`;
  return escapeHtml(normalized);
}

function sectionHeadingRuleCss(profile: PrintThemeProfile): string {
  if (profile.ruleMode === 'flanked') {
    return (
      `h2 { display: flex; align-items: center; gap: 8px; text-align: center; color: ${profile.accentColor}; }` +
      `h2::before, h2::after { content: ""; flex: 1; height: 1px; background: #9ca3af; }`
    );
  }
  if (profile.ruleMode === 'accent-bar') {
    return `h2 { color: ${profile.accentColor}; border-inline-start: 3px solid ${profile.accentColor}; border-block-end: 1px solid #e5e7eb; padding-inline-start: 6px; padding-block-end: 2px; }`;
  }
  if (profile.ruleMode === 'partial') {
    return (
      `h2 { color: ${profile.accentColor}; position: relative; padding-block-end: 3px; border-block-end: 1px solid #e2e8f0; }` +
      `h2::after { content: ""; display: block; inline-size: 42%; block-size: 2px; background: ${profile.accentColor}; margin-block-start: 2px; }`
    );
  }
  return `h2 { color: ${profile.accentColor}; border-block-end: 1px solid ${profile.accentColor}; padding-block-end: 2px; }`;
}

function buildStylesheet(doc: CanonicalCvDocument, profile: PrintThemeProfile): string {
  const bulletCount = doc.experiences.reduce((n, exp) => n + exp.bullets.length, 0);
  const fontPt = doc.paperSize === 'letter' && bulletCount > 14 ? Number((profile.baseFontPt - 0.5).toFixed(1)) : profile.baseFontPt;
  const maxWidth = doc.paperSize === 'letter' ? '8.5in' : '210mm';
  return [
    `@page { size: ${doc.paperSize}; margin: ${profile.margin}; }`,
    '* { box-sizing: border-box; }',
    `body { font-family: ${profile.fontFamily}; font-size: ${fontPt}pt; line-height: ${profile.lineHeight}; color: #111827; background: #ffffff; margin: 0; }`,
    `.sheet { max-width: ${maxWidth}; margin-inline: auto; }`,
    `header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-block-end: ${profile.headerBorder}; padding-block-end: 7px; margin-block-end: 9px; }`,
    `.header-main { flex: 1; min-width: 0; text-align: ${profile.headerAlign}; }`,
    `h1 { font-size: 19pt; margin: 0; color: ${profile.accentColor}; letter-spacing: -0.01em; }`,
    '.headline { font-size: 10pt; font-weight: 600; color: #374151; margin-block: 2px 3px; }',
    '.contact { font-size: 8.8pt; color: #374151; margin: 0; }',
    `.contact a { color: ${profile.accentColor}; text-decoration: underline; }`,
    '.strip { display: inline-block; margin-block-start: 5px; font-size: 8.2pt; background: #f3f4f6; color: #1f2937; padding-block: 2px; padding-inline: 7px; border-radius: 3px; }',
    '.photo { width: 68px; height: 84px; border: 1px solid #d1d5db; border-radius: 3px; font-size: 7.5pt; color: #6b7280; display: flex; align-items: center; justify-content: center; flex-shrink: 0; text-align: center; }',
    'section { margin-block-end: 8px; }',
    'h2 { font-size: 9.4pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; margin-block: 7px 4px; break-after: avoid; }',
    sectionHeadingRuleCss(profile),
    '.exp-item { margin-block-end: 7px; break-inside: avoid; }',
    '.entry-row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }',
    '.entry-primary { font-weight: 700; font-size: 9.8pt; text-align: start; }',
    '.entry-meta { font-size: 8.8pt; color: #4b5563; flex-shrink: 0; text-align: end; }',
    '.entry-sub { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-style: italic; font-size: 9pt; color: #4b5563; margin-block-end: 2px; }',
    'ul.bullets { margin: 2px 0 0 0; padding-inline-start: 0.22in; list-style-type: disc; list-style-position: outside; }',
    'ul.bullets li { margin-block-end: 2px; padding-inline-start: 0.04in; text-indent: 0; }',
    '.skill-row { margin-block: 0 2px; font-size: 9.2pt; }',
    'p { margin-block: 0 3px; }',
    '@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }',
  ].join('\n');
}

function renderContactHtml(doc: CanonicalCvDocument): string {
  const { contact } = doc;
  const parts: string[] = [escapeHtml(contact.location)];
  if (contact.phone) parts.push(escapeHtml(contact.phone));
  const mail = contact.email ? safeHref(contact.email, 'mailto') : null;
  if (mail && contact.email) parts.push(`<a href="${mail}">${escapeHtml(contact.email)}</a>`);
  const linkedin = contact.linkedinUrl ? safeHref(contact.linkedinUrl, 'http') : null;
  if (linkedin) parts.push(`<a href="${linkedin}">LinkedIn</a>`);
  const github = contact.githubUrl ? safeHref(contact.githubUrl, 'http') : null;
  if (github) parts.push(`<a href="${github}">GitHub</a>`);
  const portfolio = contact.portfolioUrl ? safeHref(contact.portfolioUrl, 'http') : null;
  if (portfolio) parts.push(`<a href="${portfolio}">Portfolio</a>`);
  return parts.join(' &middot; ');
}

function renderExperienceHtml(exp: CanonicalCvExperience, companyFirst: boolean): string {
  const primary = companyFirst ? exp.company : exp.roleTitle;
  const secondary = companyFirst ? exp.roleTitle : exp.company;
  const bullets = exp.bullets.length > 0
    ? `<ul class="bullets">${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
    : '';
  return (
    `<article class="exp-item">` +
    `<div class="entry-row"><span class="entry-primary">${escapeHtml(primary)}</span>` +
    `<span class="entry-meta">${escapeHtml(exp.period)}</span></div>` +
    `<div class="entry-sub"><span>${escapeHtml(secondary)}</span>` +
    `<span class="entry-meta">${escapeHtml(exp.location)}</span></div>` +
    `${bullets}</article>`
  );
}

function renderSkillsHtml(doc: CanonicalCvDocument): string {
  if (doc.skillGroups.length === 0) return '';
  const rows = doc.skillGroups
    .map((g) => `<p class="skill-row"><strong>${escapeHtml(g.category)}:</strong> ${escapeHtml(g.skills.join(', '))}</p>`)
    .join('');
  return `<section><h2>Skills</h2>${rows}</section>`;
}

/** Compiles a CanonicalCvDocument into strictly escaped, 5-theme print HTML. */
export function compilePrintHtmlCvFromDoc(doc: CanonicalCvDocument): string {
  const profile = PRINT_THEMES[doc.theme];
  const compliance = doc.complianceItems.length > 0
    ? `<div class="strip">${escapeHtml(doc.complianceItems.join(' · '))}</div>`
    : '';
  const photo = doc.showPhotoSlot ? '<div class="photo">Photo slot</div>' : '';
  const summary = doc.summary
    ? `<section><h2>${escapeHtml(doc.summaryHeading)}</h2><p>${escapeHtml(doc.summary)}</p></section>`
    : '';
  const skillsHtml = renderSkillsHtml(doc);
  const expHtml = doc.experiences.map((exp) => renderExperienceHtml(exp, profile.companyFirst)).join('');
  const langsHtml = doc.languages.length > 0
    ? `<section><h2>Languages</h2><p>${escapeHtml(doc.languages.join(' · '))}</p></section>`
    : '';
  const refsHtml = doc.refereesText
    ? `<section><h2>Referees</h2><p>${escapeHtml(doc.refereesText)}</p></section>`
    : '';
  const dir = doc.rtl ? 'rtl' : 'ltr';
  const title = `${escapeHtml(doc.contact.fullName)} — ${escapeHtml(doc.contact.headline)}`;
  return [
    `<!DOCTYPE html><html lang="en" dir="${dir}" data-archetype="${escapeHtml(doc.archetype)}" data-theme="${escapeHtml(doc.theme)}">`,
    `<head><meta charset="UTF-8" /><title>${title}</title><style>${buildStylesheet(doc, profile)}</style></head>`,
    `<body><main class="sheet"><header><div class="header-main">`,
    `<h1>${escapeHtml(doc.contact.fullName)}</h1>`,
    `<p class="headline">${escapeHtml(doc.contact.headline)}</p>`,
    `<p class="contact">${renderContactHtml(doc)}</p>${compliance}</div>${photo}</header>`,
    summary,
    doc.skillsPosition === 'top' ? skillsHtml : '',
    `<section><h2>Experience</h2>${expHtml}</section>`,
    doc.skillsPosition === 'bottom' ? skillsHtml : '',
    `<section><h2>Education</h2><p>${escapeHtml(doc.education)}</p></section>`,
    langsHtml,
    refsHtml,
    '</main></body></html>',
  ].filter(Boolean).join('');
}
