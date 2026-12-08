import type { CanonicalCvDocument, CanonicalCvExperience } from './cv-document';
import type { CvVisualTheme } from '../types/studio-v3';

interface RenderCvThemeConfig {
  readonly theme: string;
  readonly margin: string;
  readonly fontFamily: string;
  readonly accentColor: string;
  readonly alignment: 'left' | 'justified-with-no-hyphenation';
}

const THEME_CONFIG: Record<CvVisualTheme, RenderCvThemeConfig> = {
  classic_engineering: {
    theme: 'sb2nov',
    margin: '0.55in',
    fontFamily: 'New Computer Modern',
    accentColor: 'rgb(0, 0, 0)',
    alignment: 'justified-with-no-hyphenation',
  },
  engineering_ats: {
    theme: 'engineeringresumes',
    margin: '0.55in',
    fontFamily: 'XCharter',
    accentColor: 'rgb(0, 0, 0)',
    alignment: 'justified-with-no-hyphenation',
  },
  harvard_finance: {
    theme: 'harvard',
    margin: '0.6in',
    fontFamily: 'XCharter',
    accentColor: 'rgb(0, 0, 0)',
    alignment: 'justified-with-no-hyphenation',
  },
  modern_minimal: {
    theme: 'ink',
    margin: '0.65in',
    fontFamily: 'Source Sans 3',
    accentColor: 'rgb(37, 99, 235)',
    alignment: 'left',
  },
  executive_international: {
    theme: 'classic',
    margin: '0.65in',
    fontFamily: 'Source Sans 3',
    accentColor: 'rgb(27, 54, 93)',
    alignment: 'left',
  },
};

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function stripControlChars(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const isUnsafe = (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;
    out += isUnsafe ? ' ' : raw[i];
  }
  return out;
}

/** Neutralizes Typst commands/math and control characters before YAML serialization. */
export function sanitizeRenderCvText(raw: string): string {
  const noCtrl = stripControlChars(raw);
  const singleLine = noCtrl.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim();
  return singleLine
    .replace(/#(?=[A-Za-z_])/g, '# ')
    .replace(/\$\$/g, '$');
}

function yamlStr(raw: string): string {
  return JSON.stringify(sanitizeRenderCvText(raw));
}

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
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

function extractHandle(raw: string | undefined, hostPrefix: string): string | undefined {
  const clean = sanitizeRenderCvText(raw ?? '').replace(/^@+/, '');
  if (!clean) return undefined;
  const stripped = clean
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(new RegExp(`^${hostPrefix}/?`, 'i'), '')
    .replace(/^in\//i, '')
    .replace(/\/+$/, '');
  const handle = stripped.split(/[/?#]/)[0]?.trim() ?? '';
  return /^[A-Za-z0-9._-]{2,}$/.test(handle) ? handle : undefined;
}

function buildContactLines(doc: CanonicalCvDocument): string[] {
  const lines = [`  name: ${yamlStr(doc.contact.fullName || 'Candidate')}`];
  if (doc.contact.location) lines.push(`  location: ${yamlStr(doc.contact.location)}`);
  const email = sanitizeRenderCvText(doc.contact.email ?? '');
  if (EMAIL_RE.test(email)) lines.push(`  email: ${yamlStr(email)}`);
  const phone = normalizePhone(doc.contact.phone);
  if (phone) lines.push(`  phone: ${yamlStr(phone)}`);
  const website = normalizeWebsite(doc.contact.portfolioUrl);
  if (website) lines.push(`  website: ${yamlStr(website)}`);
  const networks: Array<readonly [string, string]> = [];
  const li = extractHandle(doc.contact.linkedinUrl, 'linkedin\\.com');
  if (li) networks.push(['LinkedIn', li]);
  const gh = extractHandle(doc.contact.githubUrl, 'github\\.com');
  if (gh) networks.push(['GitHub', gh]);
  if (networks.length > 0) {
    lines.push('  social_networks:');
    for (const [network, username] of networks) {
      lines.push(`    - network: ${yamlStr(network)}`, `      username: ${yamlStr(username)}`);
    }
  }
  return lines;
}

function pushSummarySection(lines: string[], doc: CanonicalCvDocument): void {
  if (!doc.summary) return;
  lines.push(`    ${yamlStr(doc.summaryHeading || 'Summary')}:`);
  lines.push(`      - ${yamlStr(doc.summary)}`);
}

function pushComplianceSection(lines: string[], doc: CanonicalCvDocument): void {
  if (doc.complianceItems.length === 0) return;
  lines.push('    "Details":');
  for (const item of doc.complianceItems) {
    const idx = item.indexOf(':');
    const label = idx > 0 ? item.slice(0, idx).trim() : 'Status';
    const details = idx > 0 ? item.slice(idx + 1).trim() : item.trim();
    if (!details) continue;
    lines.push(`      - label: ${yamlStr(label)}`, `        details: ${yamlStr(details)}`);
  }
}

function pushSkillsSection(lines: string[], doc: CanonicalCvDocument): void {
  const groups = doc.skillGroups.length > 0
    ? doc.skillGroups
    : doc.skills.length > 0
      ? [{ category: 'Technical Skills', skills: doc.skills }]
      : [];
  if (groups.length === 0) return;
  lines.push('    "Skills":');
  for (const group of groups) {
    lines.push(`      - label: ${yamlStr(group.category)}`);
    lines.push(`        details: ${yamlStr(group.skills.join(', '))}`);
  }
}

function pushExperienceEntry(lines: string[], exp: CanonicalCvExperience): void {
  lines.push(`      - company: ${yamlStr(exp.company)}`);
  lines.push(`        position: ${yamlStr(exp.roleTitle)}`);
  if (exp.location) lines.push(`        location: ${yamlStr(exp.location)}`);
  if (exp.period) lines.push(`        date: ${yamlStr(exp.period)}`);
  if (exp.bullets.length === 0) return;
  lines.push('        highlights:');
  for (const bullet of exp.bullets) {
    if (bullet.trim()) lines.push(`          - ${yamlStr(bullet)}`);
  }
}

function pushExperienceSection(lines: string[], doc: CanonicalCvDocument): void {
  if (doc.experiences.length === 0) return;
  lines.push('    "Experience":');
  for (const exp of doc.experiences) pushExperienceEntry(lines, exp);
}

function pushTrailingSections(lines: string[], doc: CanonicalCvDocument): void {
  if (doc.education) {
    lines.push('    "Education":', `      - ${yamlStr(doc.education)}`);
  }
  if (doc.skillsPosition === 'bottom') pushSkillsSection(lines, doc);
  if (doc.languages.length > 0) {
    lines.push('    "Languages":', `      - label: "Languages"`, `        details: ${yamlStr(doc.languages.join(', '))}`);
  }
  if (doc.refereesText) {
    lines.push('    "Referees":', `      - ${yamlStr(doc.refereesText)}`);
  }
}

function buildDesignLines(doc: CanonicalCvDocument): string[] {
  const cfg = THEME_CONFIG[doc.theme];
  const pageSize = doc.paperSize === 'letter' ? 'us-letter' : 'a4';
  const f = yamlStr(cfg.fontFamily);
  return [
    'design:',
    `  theme: ${yamlStr(cfg.theme)}`,
    '  page:',
    `    size: ${yamlStr(pageSize)}`,
    `    top_margin: ${yamlStr(cfg.margin)}`,
    `    bottom_margin: ${yamlStr(cfg.margin)}`,
    `    left_margin: ${yamlStr(cfg.margin)}`,
    `    right_margin: ${yamlStr(cfg.margin)}`,
    '    show_footer: false',
    '    show_top_note: false',
    '  colors:',
    `    name: ${yamlStr(cfg.accentColor)}`,
    `    headline: ${yamlStr(cfg.accentColor)}`,
    `    section_titles: ${yamlStr(cfg.accentColor)}`,
    `    links: ${yamlStr(cfg.accentColor)}`,
    '  typography:',
    `    alignment: ${yamlStr(cfg.alignment)}`,
    '    font_family:',
    `      body: ${f}`,
    `      name: ${f}`,
    `      headline: ${f}`,
    `      connections: ${f}`,
    `      section_titles: ${f}`,
    '  sections:',
    '    space_between_regular_entries: "0.65em"',
    '    space_between_text_based_entries: "0.2em"',
  ];
}

/** Compiles a CanonicalCvDocument into a RenderCV 2.8 YAML string across all 5 themes. */
export function compileRenderCvYaml(doc: CanonicalCvDocument): string {
  const lines = ['cv:', ...buildContactLines(doc), '  sections:'];
  pushSummarySection(lines, doc);
  pushComplianceSection(lines, doc);
  if (doc.skillsPosition === 'top') pushSkillsSection(lines, doc);
  pushExperienceSection(lines, doc);
  pushTrailingSections(lines, doc);
  lines.push(...buildDesignLines(doc));
  return `${lines.join('\n')}\n`;
}
