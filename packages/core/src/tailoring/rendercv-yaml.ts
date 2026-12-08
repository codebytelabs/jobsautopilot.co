import {
  resolveVisualTheme,
  type CanonicalCvDocument,
  type CanonicalCvEducation,
  type CanonicalCvExperience,
} from './cv-document';
import type { CvVisualTheme } from '../types/studio-v3';

interface RenderCvThemeConfig {
  readonly theme: string; readonly margin: string; readonly fontFamily: string;
  readonly accentColor: string; readonly alignment: 'left' | 'justified-with-no-hyphenation';
}

const THEME_CONFIG: Record<CvVisualTheme, RenderCvThemeConfig> = {
  classic_engineering: { theme: 'sb2nov', margin: '0.55in', fontFamily: 'New Computer Modern', accentColor: 'rgb(0, 0, 0)', alignment: 'justified-with-no-hyphenation' },
  engineering_ats: { theme: 'engineeringresumes', margin: '0.55in', fontFamily: 'XCharter', accentColor: 'rgb(0, 0, 0)', alignment: 'justified-with-no-hyphenation' },
  harvard_finance: { theme: 'harvard', margin: '0.6in', fontFamily: 'EB Garamond', accentColor: 'rgb(64, 64, 64)', alignment: 'left' },
  modern_minimal: { theme: 'ink', margin: '0.65in', fontFamily: 'Liberation Serif', accentColor: 'rgb(0, 0, 0)', alignment: 'left' },
  executive_international: { theme: 'classic', margin: '0.65in', fontFamily: 'Source Sans 3', accentColor: 'rgb(27, 54, 93)', alignment: 'left' },
};

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const RENDERCV_DATE_RE = /^(?:\d{4}(?:-\d{2}(?:-\d{2})?)?|present)$/i;

/** Neutralizes Typst commands/math and control characters before YAML serialization. */
export function sanitizeRenderCvText(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const unsafe = (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;
    out += unsafe ? ' ' : raw[i];
  }
  return out.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().replace(/#(?=[A-Za-z_])/g, '# ').replace(/\$\$/g, '$');
}

const yamlStr = (raw: string): string => JSON.stringify(sanitizeRenderCvText(raw));

function normalizePhone(raw: string | undefined): string | undefined {
  const clean = sanitizeRenderCvText(raw ?? '');
  if (!clean.startsWith('+')) return undefined;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 ? clean : undefined;
}

function normalizeWebsite(raw: string | undefined): string | undefined {
  const clean = sanitizeRenderCvText(raw ?? '');
  if (!clean) return undefined;
  const candidate = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  try { const u = new URL(candidate); return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined; } catch { return undefined; }
}

function extractHandle(raw: string | undefined, hostPrefix: string): string | undefined {
  const clean = sanitizeRenderCvText(raw ?? '').replace(/^@+/, '');
  if (!clean) return undefined;
  const handle = (clean.replace(/^https?:\/\/(www\.)?/i, '').replace(new RegExp(`^${hostPrefix}/?`, 'i'), '').replace(/^in\//i, '').replace(/\/+$/, '').split(/[/?#]/)[0] ?? '').trim();
  return /^[A-Za-z0-9._-]{2,}$/.test(handle) ? handle : undefined;
}

function normalizeRenderCvDate(raw: string | undefined): string | undefined {
  const clean = sanitizeRenderCvText(raw ?? '').toLowerCase();
  if (!clean) return undefined;
  if (/^(present|current|now|ongoing|heute|actuel)$/.test(clean)) return 'present';
  return RENDERCV_DATE_RE.test(clean) ? clean : undefined;
}

function splitDatePair(startRaw?: string, endRaw?: string, periodRaw?: string): { startDate?: string; endDate?: string } {
  const s = normalizeRenderCvDate(startRaw);
  const e = normalizeRenderCvDate(endRaw);
  if (s) return { startDate: s, ...(e ? { endDate: e } : {}) };
  const parts = (periodRaw ?? '').split(/\s*(?:-|–|—|\bto\b)\s*/i).map((p) => p.trim()).filter(Boolean);
  const ps = normalizeRenderCvDate(parts[0]);
  const pe = normalizeRenderCvDate(parts[1]);
  return ps ? { startDate: ps, ...(pe ? { endDate: pe } : {}) } : {};
}

function buildContactLines(doc: CanonicalCvDocument): string[] {
  const lines = [`  name: ${yamlStr(doc.contact.fullName || 'Candidate')}`];
  if (doc.contact.headline) lines.push(`  headline: ${yamlStr(doc.contact.headline)}`);
  if (doc.contact.location) lines.push(`  location: ${yamlStr(doc.contact.location)}`);
  const email = sanitizeRenderCvText(doc.contact.email ?? '');
  if (EMAIL_RE.test(email)) lines.push(`  email: ${yamlStr(email)}`);
  const phone = normalizePhone(doc.contact.phone);
  if (phone) lines.push(`  phone: ${yamlStr(phone)}`);
  const website = normalizeWebsite(doc.contact.portfolioUrl);
  if (website) lines.push(`  website: ${yamlStr(website)}`);
  const nets: Array<readonly [string, string]> = [];
  const li = extractHandle(doc.contact.linkedinUrl, 'linkedin\\.com'); if (li) nets.push(['LinkedIn', li]);
  const gh = extractHandle(doc.contact.githubUrl, 'github\\.com'); if (gh) nets.push(['GitHub', gh]);
  if (nets.length > 0) {
    lines.push('  social_networks:');
    for (const [network, username] of nets) lines.push(`    - network: ${yamlStr(network)}`, `      username: ${yamlStr(username)}`);
  }
  return lines;
}

function pushSkillsSection(lines: string[], doc: CanonicalCvDocument): void {
  const groups = doc.skillGroups.length > 0 ? doc.skillGroups : doc.skills.length > 0 ? [{ category: 'Technical Skills', skills: doc.skills }] : [];
  if (groups.length === 0) return;
  lines.push('    "Skills":');
  for (const g of groups) lines.push(`      - label: ${yamlStr(g.category)}`, `        details: ${yamlStr(g.skills.join(', '))}`);
}

function pushExperienceEntry(lines: string[], exp: CanonicalCvExperience): void {
  lines.push(`      - company: ${yamlStr(exp.company)}`, `        position: ${yamlStr(exp.roleTitle)}`);
  if (exp.location) lines.push(`        location: ${yamlStr(exp.location)}`);
  const dates = splitDatePair(exp.startDate, exp.endDate, exp.period);
  if (dates.startDate) { lines.push(`        start_date: ${yamlStr(dates.startDate)}`); if (dates.endDate) lines.push(`        end_date: ${yamlStr(dates.endDate)}`); }
  else if (exp.period) lines.push(`        date: ${yamlStr(exp.period)}`);
  if (exp.bullets.length === 0) return;
  lines.push('        highlights:');
  for (const b of exp.bullets) if (b.trim()) lines.push(`          - ${yamlStr(b)}`);
}

function pushEducationEntry(lines: string[], edu: CanonicalCvEducation): void {
  lines.push(`      - institution: ${yamlStr(edu.institution || edu.degree)}`);
  if (edu.fieldOfStudy || edu.degree) lines.push(`        area: ${yamlStr(edu.fieldOfStudy || edu.degree)}`);
  if (edu.degree && edu.institution) lines.push(`        degree: ${yamlStr(edu.degree)}`);
  if (edu.location) lines.push(`        location: ${yamlStr(edu.location)}`);
  const dates = splitDatePair(edu.startDate, edu.endDate, edu.period);
  if (dates.startDate) { lines.push(`        start_date: ${yamlStr(dates.startDate)}`); if (dates.endDate) lines.push(`        end_date: ${yamlStr(dates.endDate)}`); }
  else if (edu.period) lines.push(`        date: ${yamlStr(edu.period)}`);
  const hl = [...(edu.gpa ? [`GPA: ${edu.gpa}`] : []), ...(edu.highlights ?? [])];
  if (hl.length > 0) { lines.push('        highlights:'); for (const h of hl) lines.push(`          - ${yamlStr(h)}`); }
}

function pushProjectsAndPubs(lines: string[], doc: CanonicalCvDocument): void {
  if (doc.projects?.length) {
    lines.push('    "Projects":');
    for (const p of doc.projects) {
      lines.push(`      - name: ${yamlStr(p.name)}`);
      if (p.date) lines.push(`        date: ${yamlStr(p.date)}`);
      if (p.highlights.length > 0) { lines.push('        highlights:'); for (const h of p.highlights) lines.push(`          - ${yamlStr(h)}`); }
    }
  }
  if (doc.publications?.length) {
    lines.push('    "Publications":');
    for (const pub of doc.publications) {
      lines.push(`      - title: ${yamlStr(pub.title)}`);
      if (pub.venue) lines.push(`        journal: ${yamlStr(pub.venue)}`);
      if (pub.date) lines.push(`        date: ${yamlStr(pub.date)}`);
    }
  }
}

function pushTrailingSections(lines: string[], doc: CanonicalCvDocument): void {
  if (doc.educationEntries?.length) { lines.push('    "Education":'); for (const edu of doc.educationEntries) pushEducationEntry(lines, edu); }
  else if (doc.education) lines.push('    "Education":', `      - ${yamlStr(doc.education)}`);
  if (doc.skillsPosition === 'bottom') pushSkillsSection(lines, doc);
  if (doc.certifications?.length) { lines.push('    "Certifications":'); for (const c of doc.certifications) lines.push(`      - label: ${yamlStr(c.name)}`, `        details: ${yamlStr([c.issuer, c.date, c.credentialId].filter(Boolean).join(' · ') || 'Verified')}`); }
  if (doc.awards?.length) { lines.push('    "Awards":'); for (const a of doc.awards) lines.push(`      - label: ${yamlStr(a.title)}`, `        details: ${yamlStr([a.issuer, a.date].filter(Boolean).join(' · ') || a.title)}`); }
  pushProjectsAndPubs(lines, doc);
  for (const custom of doc.customSections ?? []) {
    if (!custom.items.length) continue;
    lines.push(`    ${yamlStr(custom.title)}:`);
    for (const item of custom.items) lines.push(`      - ${yamlStr(item.heading ? `${item.heading}: ${item.text}` : item.text)}`);
  }
  if (doc.languages.length > 0) lines.push('    "Languages":', '      - label: "Languages"', `        details: ${yamlStr(doc.languages.join(', '))}`);
  if (doc.refereesText) lines.push('    "Referees":', `      - ${yamlStr(doc.refereesText)}`);
}

function buildDesignAndLocale(doc: CanonicalCvDocument): string[] {
  const cfg = THEME_CONFIG[resolveVisualTheme(doc.theme)];
  const margin = doc.pageDensity === '1_page_compact' ? '0.48in' : cfg.margin;
  const f = yamlStr(cfg.fontFamily);
  const kw = doc.skills.map(sanitizeRenderCvText).filter((s) => s.length >= 2 && s.length <= 28 && !s.includes('#') && !s.includes('$')).slice(0, 10);
  return [
    'design:', `  theme: ${yamlStr(cfg.theme)}`, '  page:', `    size: ${yamlStr(doc.paperSize === 'letter' ? 'us-letter' : 'a4')}`,
    `    top_margin: ${yamlStr(margin)}`, `    bottom_margin: ${yamlStr(margin)}`, `    left_margin: ${yamlStr(margin)}`, `    right_margin: ${yamlStr(margin)}`,
    '    show_footer: false', '    show_top_note: false', '  colors:', `    name: ${yamlStr(cfg.accentColor)}`, `    headline: ${yamlStr(cfg.accentColor)}`,
    `    section_titles: ${yamlStr(cfg.accentColor)}`, `    links: ${yamlStr(cfg.accentColor)}`, '  typography:', `    alignment: ${yamlStr(cfg.alignment)}`,
    '    font_family:', `      body: ${f}`, `      name: ${f}`, `      headline: ${f}`, `      connections: ${f}`, `      section_titles: ${f}`,
    '  sections:', `    space_between_regular_entries: ${yamlStr(doc.pageDensity === '1_page_compact' ? '0.45em' : '0.65em')}`, '    space_between_text_based_entries: "0.2em"',
    'locale:', `  language: ${yamlStr(doc.countryPack === 'gulf_mena' || doc.rtl ? 'arabic' : 'english')}`,
    ...(kw.length > 0 ? ['settings:', '  bold_keywords:', ...kw.map((k) => `    - ${yamlStr(k)}`)] : []),
  ];
}

/** Compiles a CanonicalCvDocument into a RenderCV 2.8 YAML string across all 5 themes. */
export function compileRenderCvYaml(doc: CanonicalCvDocument): string {
  const lines = ['cv:', ...buildContactLines(doc), '  sections:'];
  if (doc.summary) lines.push(`    ${yamlStr(doc.summaryHeading || 'Summary')}:`, `      - ${yamlStr(doc.summary)}`);
  if (doc.complianceItems.length > 0) {
    lines.push('    "Details":');
    for (const item of doc.complianceItems) {
      const idx = item.indexOf(':');
      const [label, details] = [idx > 0 ? item.slice(0, idx).trim() : 'Status', idx > 0 ? item.slice(idx + 1).trim() : item.trim()];
      if (details) lines.push(`      - label: ${yamlStr(label)}`, `        details: ${yamlStr(details)}`);
    }
  }
  if (doc.skillsPosition === 'top') pushSkillsSection(lines, doc);
  if (doc.experiences.length > 0) { lines.push('    "Experience":'); for (const exp of doc.experiences) pushExperienceEntry(lines, exp); }
  pushTrailingSections(lines, doc);
  lines.push(...buildDesignAndLocale(doc));
  return `${lines.join('\n')}\n`;
}

const escapeTypst = (raw: string): string => sanitizeRenderCvText(raw).replace(/([\\#$@<>*_[\]"`])/g, '\\$1');

function formatTypstInline(raw: string): string {
  const clean = sanitizeRenderCvText(raw);
  const parts: string[] = [];
  let idx = 0;
  const boldRe = /\*\*([^*]+)\*\*/g;
  for (let m = boldRe.exec(clean); m !== null; m = boldRe.exec(clean)) {
    if (m.index > idx) parts.push(escapeTypst(clean.slice(idx, m.index)));
    parts.push(`#strong[${escapeTypst(m[1] ?? '')}]`);
    idx = m.index + m[0].length;
  }
  if (idx < clean.length) parts.push(escapeTypst(clean.slice(idx)));
  return parts.join('');
}

function typstContactRow(doc: CanonicalCvDocument): string {
  const { contact } = doc;
  const items: string[] = [];
  if (contact.location) items.push(escapeTypst(contact.location));
  if (contact.phone) items.push(escapeTypst(contact.phone));
  if (contact.email) items.push(`#link(${JSON.stringify(`mailto:${contact.email.trim()}`)})[${escapeTypst(contact.email)}]`);
  for (const url of [contact.linkedinUrl, contact.githubUrl, contact.portfolioUrl]) {
    if (url) items.push(`#link(${JSON.stringify(normalizeWebsite(url) ?? url)})[${escapeTypst(url)}]`);
  }
  return items.join(' | ');
}

function buildTypstSections(doc: CanonicalCvDocument, isHarvard: boolean, headingColor: string): string[] {
  const head = (t: string): string => `#v(0.5em)\n#block(sticky: true)[#text(size: 10.5pt, weight: "bold", fill: ${headingColor})[${escapeTypst(t.toUpperCase())}]#v(-0.55em)#line(length: 100%, stroke: 0.75pt + ${headingColor})]`;
  const out: string[] = [];
  if (doc.summary) out.push(`${head(isHarvard ? 'Summary' : doc.summaryHeading)}\n${formatTypstInline(doc.summary)}`);
  if (doc.experiences.length) {
    const expBlocks = doc.experiences.map((exp) => {
      const comp = isHarvard ? exp.company.toUpperCase() : exp.company;
      const rightTop = isHarvard ? exp.location : [exp.location, exp.period].filter(Boolean).join(' · ');
      const row2 = isHarvard ? `#grid(columns: (1fr, auto), [${escapeTypst(exp.roleTitle)}], [${escapeTypst(exp.period)}])` : `#emph[${escapeTypst(exp.roleTitle)}]`;
      return `#block(breakable: false)[#grid(columns: (1fr, auto), [*${escapeTypst(comp)}*], [${escapeTypst(rightTop)}])\n${row2}]\n${exp.bullets.map((b) => `- ${formatTypstInline(b)}`).join('\n')}`;
    });
    out.push(`${head(isHarvard ? 'Work Experience' : 'Experience')}\n${expBlocks.join('\n#v(0.4em)\n')}`);
  }
  if (doc.educationEntries?.length) {
    const edus = doc.educationEntries.map((edu) => `#block(breakable: false)[#grid(columns: (1fr, auto), [*${escapeTypst(isHarvard ? edu.institution.toUpperCase() : edu.institution)}*], [${escapeTypst(edu.location ?? '')}])\n#grid(columns: (1fr, auto), [${escapeTypst([edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in '))}], [${escapeTypst(edu.period || '')}])]`);
    out.push(`${head('Education')}\n${edus.join('\n#v(0.3em)\n')}`);
  } else if (doc.education) out.push(`${head('Education')}\n${escapeTypst(doc.education)}`);
  if (doc.certifications?.length) out.push(`${head('Certifications')}\n${doc.certifications.map((c) => `- *${escapeTypst(c.name)}*${c.issuer ? ` — ${escapeTypst(c.issuer)}` : ''}`).join('\n')}`);
  if (doc.projects?.length) out.push(`${head('Projects')}\n${doc.projects.map((p) => `*${escapeTypst(p.name)}*\n${p.highlights.map((h) => `- ${formatTypstInline(h)}`).join('\n')}`).join('\n')}`);
  if (doc.awards?.length) out.push(`${head('Awards')}\n${doc.awards.map((a) => `- *${escapeTypst(a.title)}*`).join('\n')}`);
  if (doc.languages.length) out.push(`${head('Languages')}\n${escapeTypst(doc.languages.join(' · '))}`);
  if (doc.skillGroups.length) out.push(`${head('Skills')}\n${doc.skillGroups.map((g) => `*${escapeTypst(g.category)}:* ${escapeTypst(g.skills.join(', '))}`).join(' \\\n')}`);
  return out;
}

/** Compiles native Typst source for custom themes (`harvard_finance` / `modern_minimal`); returns null for built-in RenderCV themes. */
export function compileCustomTypstForTheme(doc: CanonicalCvDocument, themeOverride?: CvVisualTheme | string): string | null {
  const theme = resolveVisualTheme(themeOverride ?? doc.theme);
  if (theme !== 'harvard_finance' && theme !== 'modern_minimal') return null;
  const isHarvard = theme === 'harvard_finance';
  const compact = doc.pageDensity === '1_page_compact';
  const headingColor = isHarvard ? 'rgb("#404040")' : 'rgb("#000000")';
  const nameTitle = isHarvard ? doc.contact.fullName.toUpperCase() : doc.contact.fullName;
  return [
    `#set page(paper: ${JSON.stringify(doc.paperSize === 'letter' ? 'us-letter' : 'a4')}, margin: ${compact ? '0.45in' : isHarvard ? '0.55in' : '0.6in'})`,
    `#set text(font: ${JSON.stringify(isHarvard ? 'EB Garamond' : 'Liberation Serif')}, size: ${compact ? '9.5pt' : '10pt'}, fill: rgb("#000000")${doc.rtl ? ', dir: rtl' : ''})`,
    `#set par(leading: ${compact ? '0.52em' : isHarvard ? '0.58em' : '0.78em'}, justify: false)`,
    `#set list(indent: ${isHarvard ? '0.19in' : '0.18in'}, marker: [${isHarvard ? '●' : '•'}])`,
    `#align(center)[#text(size: ${isHarvard ? '16pt' : '14pt'}, weight: "bold", fill: ${headingColor})[${escapeTypst(nameTitle)}]]`,
    '#v(-0.4em)',
    `#align(center)[#text(size: 9.2pt)[${typstContactRow(doc)}]]`,
    ...buildTypstSections(doc, isHarvard, headingColor),
  ].join('\n');
}