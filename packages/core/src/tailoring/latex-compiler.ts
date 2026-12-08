import type { CvVisualTheme } from '../types/studio-v3';
import { resolveVisualTheme, type CanonicalCvDocument, type CanonicalCvExperience } from './cv-document';

const LATEX_SPECIAL = /[%&$#_{}~^\\]/g;
const LATEX_ESCAPE_MAP: Record<string, string> = {
  '%': '\\%',
  '&': '\\&',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
  '\\': '\\textbackslash{}',
};

interface LatexThemeSpec {
  readonly fontSetup: string;
  readonly accentRgb: string;
  readonly marginX: string;
  readonly textWidthAdd: string;
  readonly headerAlign: 'center' | 'flushleft';
  readonly sectionCenter: boolean;
  readonly ruleThickness: string;
  readonly companyFirst: boolean;
}

const LATEX_THEMES: Record<CvVisualTheme, LatexThemeSpec> = {
  classic_engineering: {
    fontSetup: '', accentRgb: '17,24,39', marginX: '-0.55in', textWidthAdd: '1.1in',
    headerAlign: 'center', sectionCenter: false, ruleThickness: '0.6pt', companyFirst: false,
  },
  engineering_ats: {
    fontSetup: '\\usepackage{charter}', accentRgb: '9,9,11', marginX: '-0.58in', textWidthAdd: '1.16in',
    headerAlign: 'center', sectionCenter: false, ruleThickness: '0.5pt', companyFirst: false,
  },
  harvard_finance: {
    fontSetup: '\\usepackage{ebgaramond}', accentRgb: '64,64,64', marginX: '-0.55in', textWidthAdd: '1.1in',
    headerAlign: 'center', sectionCenter: false, ruleThickness: '0.75pt', companyFirst: true,
  },
  modern_minimal: {
    fontSetup: '\\renewcommand{\\familydefault}{\\sfdefault}', accentRgb: '37,99,235', marginX: '-0.48in',
    textWidthAdd: '0.96in', headerAlign: 'flushleft', sectionCenter: false, ruleThickness: '1.2pt', companyFirst: false,
  },
  executive_international: {
    fontSetup: '\\renewcommand{\\familydefault}{\\sfdefault}', accentRgb: '27,54,93', marginX: '-0.48in',
    textWidthAdd: '0.96in', headerAlign: 'flushleft', sectionCenter: false, ruleThickness: '0.9pt', companyFirst: false,
  },
};

/** Escapes LaTeX reserved characters so user text compiles without syntax errors. */
export function escapeLatex(text: string): string {
  return text.replace(LATEX_SPECIAL, (ch) => LATEX_ESCAPE_MAP[ch] ?? ch);
}

function formatRichLatex(text: string): string {
  const parts: string[] = [];
  let idx = 0;
  const boldRe = /\*\*([^*]+)\*\*/g;
  for (let m = boldRe.exec(text); m !== null; m = boldRe.exec(text)) {
    if (m.index > idx) parts.push(escapeLatex(text.slice(idx, m.index)));
    parts.push(`\\textbf{${escapeLatex(m[1] ?? '')}}`);
    idx = m.index + m[0].length;
  }
  if (idx < text.length) parts.push(escapeLatex(text.slice(idx)));
  return parts.join('');
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProto.replace(/[%#&{}~^\\]/g, '');
}

function buildPreamble(doc: CanonicalCvDocument, spec: LatexThemeSpec): string {
  const paper = doc.paperSize === 'letter' ? 'letterpaper' : 'a4paper';
  const bulletTotal = doc.experiences.reduce((sum, exp) => sum + exp.bullets.length, 0);
  const compact = doc.pageDensity === '1_page_compact' || (doc.pageDensity !== 'full_unabridged' && doc.paperSize === 'letter' && bulletTotal > 16);
  const pt = compact ? '10pt' : '11pt';
  const align = spec.sectionCenter ? '\\filcenter' : '\\raggedright';
  return [
    `\\documentclass[${paper},${pt}]{article}`,
    '\\usepackage[T1]{fontenc}',
    '\\usepackage[empty]{fullpage}',
    '\\usepackage{titlesec}',
    '\\usepackage[usenames,dvipsnames]{color}',
    '\\usepackage{enumitem}',
    '\\usepackage[hidelinks]{hyperref}',
    '\\usepackage{tabularx}',
    '\\input{glyphtounicode}',
    spec.fontSetup,
    `\\definecolor{accent}{RGB}{${spec.accentRgb}}`,
    `\\addtolength{\\oddsidemargin}{${spec.marginX}}`,
    `\\addtolength{\\evensidemargin}{${spec.marginX}}`,
    `\\addtolength{\\textwidth}{${spec.textWidthAdd}}`,
    '\\addtolength{\\topmargin}{-0.6in}',
    '\\addtolength{\\textheight}{1.2in}',
    '\\urlstyle{same}',
    '\\raggedbottom',
    '\\raggedright',
    '\\setlength{\\tabcolsep}{0in}',
    '\\setcounter{secnumdepth}{0}',
    `\\titleformat{\\section}{\\vspace{-5pt}\\scshape${align}\\large\\bfseries}{}{0em}{}[\\color{accent}\\titlerule[${spec.ruleThickness}] \\vspace{-4pt}]`,
    '\\pdfgentounicode=1',
    '\\newcommand{\\resumeItem}[1]{\\item\\small{#1 \\vspace{-2pt}}}',
    '\\newcommand{\\resumeSubheading}[4]{\\vspace{-2pt}\\item\\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}\\textbf{#1} & #2 \\\\\\textit{\\small#3} & \\textit{\\small #4} \\\\\\end{tabular*}\\vspace{-6pt}}',
    '\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.12in, label={}]}',
    '\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}',
    '\\newcommand{\\resumeItemListStart}{\\begin{itemize}[leftmargin=0.18in]}',
    '\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}',
  ].filter(Boolean).join('\n');
}

function buildContactTokens(doc: CanonicalCvDocument): string[] {
  const { contact } = doc;
  const parts: string[] = [escapeLatex(contact.location)];
  if (contact.phone) parts.push(escapeLatex(contact.phone));
  if (contact.email) {
    const safeMail = contact.email.trim().replace(/[%#&{}~^\\\s]/g, '');
    parts.push(`\\href{mailto:${safeMail}}{\\underline{${escapeLatex(contact.email)}}}`);
  }
  if (contact.linkedinUrl) parts.push(`\\href{${normalizeUrl(contact.linkedinUrl)}}{\\underline{LinkedIn}}`);
  if (contact.githubUrl) parts.push(`\\href{${normalizeUrl(contact.githubUrl)}}{\\underline{GitHub}}`);
  if (contact.portfolioUrl) parts.push(`\\href{${normalizeUrl(contact.portfolioUrl)}}{\\underline{Portfolio}}`);
  return parts;
}

function buildHeader(doc: CanonicalCvDocument, spec: LatexThemeSpec): string {
  const env = spec.headerAlign;
  const titleStyle = spec.headerAlign === 'flushleft' ? '\\bfseries\\color{accent}' : '\\scshape';
  const contactLine = buildContactTokens(doc).join(' $|$ ');
  const compliance = doc.complianceItems.length > 0
    ? ` \\\\ \\vspace{2pt}\n    \\footnotesize{${escapeLatex(doc.complianceItems.join(' | '))}}`
    : '';
  return [
    `\\begin{${env}}`,
    `    {\\Huge ${titleStyle} ${escapeLatex(doc.contact.fullName)}} \\\\ \\vspace{2pt}`,
    `    \\small ${escapeLatex(doc.contact.headline)} \\\\ \\vspace{2pt}`,
    `    \\small ${contactLine}${compliance}`,
    `\\end{${env}}`,
  ].join('\n');
}

function buildSkillsSection(doc: CanonicalCvDocument): string {
  if (doc.skillGroups.length === 0) return '';
  const rows = doc.skillGroups
    .map((g) => `     \\textbf{${escapeLatex(g.category)}}{: ${escapeLatex(g.skills.join(', '))}}`)
    .join(' \\\\\n');
  return [
    '\\section{Skills}',
    ' \\begin{itemize}[leftmargin=0.12in, label={}]',
    '    \\small{\\item{',
    rows,
    '    }}',
    ' \\end{itemize}',
  ].join('\n');
}

function renderExperienceEntry(exp: CanonicalCvExperience, companyFirst: boolean, uppercaseCompany: boolean): string {
  const rawPrimary = companyFirst ? exp.company : exp.roleTitle;
  const primary = uppercaseCompany && companyFirst ? rawPrimary.toUpperCase() : rawPrimary;
  const secondary = companyFirst ? exp.roleTitle : exp.company;
  const rightTop = companyFirst ? exp.location : exp.period;
  const rightSub = companyFirst ? exp.period : exp.location;
  const heading = `    \\resumeSubheading\n      {${escapeLatex(primary)}}{${escapeLatex(rightTop)}}\n      {${escapeLatex(secondary)}}{${escapeLatex(rightSub)}}`;
  if (exp.bullets.length === 0) return heading;
  const items = exp.bullets.map((b) => `        \\resumeItem{${formatRichLatex(b)}}`).join('\n');
  return `${heading}\n      \\resumeItemListStart\n${items}\n      \\resumeItemListEnd`;
}

function buildExperienceSection(doc: CanonicalCvDocument, companyFirst: boolean, uppercaseCompany: boolean): string {
  const entries = doc.experiences.map((exp) => renderExperienceEntry(exp, companyFirst, uppercaseCompany)).join('\n');
  return [
    '\\section{Experience}',
    '  \\resumeSubHeadingListStart',
    entries,
    '  \\resumeSubHeadingListEnd',
  ].join('\n');
}

function buildEducationSection(doc: CanonicalCvDocument): string {
  if (doc.educationEntries?.length) {
    const entries = doc.educationEntries.map((edu) => {
      const deg = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ');
      const dates = edu.period || [edu.startDate, edu.endDate].filter(Boolean).join(' -- ');
      return `    \\resumeSubheading\n      {${escapeLatex(edu.institution || deg)}}{${escapeLatex(edu.location ?? '')}}\n      {${escapeLatex(deg)}}{${escapeLatex(dates)}}`;
    }).join('\n');
    return `\\section{Education}\n  \\resumeSubHeadingListStart\n${entries}\n  \\resumeSubHeadingListEnd`;
  }
  return `\\section{Education}\n\\small{${escapeLatex(doc.education)}}`;
}

function buildOptionalSections(doc: CanonicalCvDocument): string[] {
  const out: string[] = [];
  if (doc.certifications?.length) {
    const items = doc.certifications.map((c) => `  \\resumeItem{\\textbf{${escapeLatex(c.name)}}${c.issuer ? ` -- ${escapeLatex(c.issuer)}` : ''}${c.date ? ` (${escapeLatex(c.date)})` : ''}}`).join('\n');
    out.push(`\\section{Certifications}\n\\resumeItemListStart\n${items}\n\\resumeItemListEnd`);
  }
  if (doc.projects?.length) {
    const entries = doc.projects.map((p) => {
      const items = p.highlights.map((h) => `        \\resumeItem{${formatRichLatex(h)}}`).join('\n');
      const head = `    \\resumeSubheading{${escapeLatex(p.name)}}{${escapeLatex(p.date ?? '')}}{${escapeLatex(p.role ?? '')}}{}`;
      return items ? `${head}\n      \\resumeItemListStart\n${items}\n      \\resumeItemListEnd` : head;
    }).join('\n');
    out.push(`\\section{Projects}\n  \\resumeSubHeadingListStart\n${entries}\n  \\resumeSubHeadingListEnd`);
  }
  if (doc.awards?.length) {
    const items = doc.awards.map((a) => `  \\resumeItem{\\textbf{${escapeLatex(a.title)}}${a.issuer ? ` -- ${escapeLatex(a.issuer)}` : ''}}`).join('\n');
    out.push(`\\section{Awards}\n\\resumeItemListStart\n${items}\n\\resumeItemListEnd`);
  }
  if (doc.publications?.length) {
    const items = doc.publications.map((p) => `  \\resumeItem{\\textbf{${escapeLatex(p.title)}}${p.venue ? `, ${escapeLatex(p.venue)}` : ''}${p.date ? ` (${escapeLatex(p.date)})` : ''}}`).join('\n');
    out.push(`\\section{Publications}\n\\resumeItemListStart\n${items}\n\\resumeItemListEnd`);
  }
  for (const custom of doc.customSections ?? []) {
    if (!custom.items.length) continue;
    const items = custom.items.map((i) => `  \\resumeItem{${formatRichLatex(i.heading ? `**${i.heading}**: ${i.text}` : i.text)}}`).join('\n');
    out.push(`\\section{${escapeLatex(custom.title)}}\n\\resumeItemListStart\n${items}\n\\resumeItemListEnd`);
  }
  return out;
}

/** Compiles a CanonicalCvDocument into a publication-grade Jake's/ATS LaTeX document. */
export function compileLatexCvFromDoc(doc: CanonicalCvDocument): string {
  const theme = resolveVisualTheme(doc.theme);
  const spec = LATEX_THEMES[theme];
  const skills = buildSkillsSection(doc);
  const summary = doc.summary
    ? `\\section{${escapeLatex(doc.summaryHeading)}}\n\\small{${formatRichLatex(doc.summary)}}`
    : '';
  const languages = doc.languages.length > 0
    ? `\\section{Languages}\n\\small{${escapeLatex(doc.languages.join(' · '))}}`
    : '';
  const referees = doc.refereesText
    ? `\\section{Referees}\n\\small{${escapeLatex(doc.refereesText)}}`
    : '';
  const sections = [
    buildHeader(doc, spec),
    summary,
    doc.skillsPosition === 'top' ? skills : '',
    buildExperienceSection(doc, spec.companyFirst, theme === 'harvard_finance'),
    doc.skillsPosition === 'bottom' ? skills : '',
    buildEducationSection(doc),
    ...buildOptionalSections(doc),
    languages,
    referees,
  ].filter(Boolean);
  return `${buildPreamble(doc, spec)}\n\n\\begin{document}\n\n${sections.join('\n\n')}\n\n\\end{document}`;
}
