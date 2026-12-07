import { CV_ARCHETYPES, type CanonicalArchetypeId } from '../country/archetype-resolver';
import type { BaseCvProfile, ProfileLoop, RestitchedCvPacket } from '../types/autopilot';
import type { AnswerVault, CvVisualTheme } from '../types/studio-v3';

export interface CvCompilerInput {
  readonly baseCv: BaseCvProfile;
  readonly loop: ProfileLoop;
  readonly packet: RestitchedCvPacket;
  readonly archetype: CanonicalArchetypeId;
  readonly theme: CvVisualTheme;
  readonly vault: AnswerVault;
}

const LATEX_SPECIAL = /[%&$#_{}~^\\]/g;

export function escapeLatex(text: string): string {
  return text.replace(LATEX_SPECIAL, (ch) => {
    const map: Record<string, string> = {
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
    return map[ch] ?? ch;
  });
}

function bulletMap(packet: RestitchedCvPacket): Map<string, string> {
  return new Map(packet.bulletDiffs.map((d) => [d.originalBullet, d.restitchedBullet]));
}

function rewrittenBullet(original: string, packet: RestitchedCvPacket): string {
  return bulletMap(packet).get(original) ?? original;
}

function countBullets(baseCv: BaseCvProfile): number {
  return baseCv.experiences.reduce((n, e) => n + e.bullets.length, 0);
}

function fontStack(theme: CvVisualTheme): string {
  return theme === 'modern_minimal'
    ? '"Geist", system-ui, -apple-system, sans-serif'
    : 'Georgia, "Newsreader", "Times New Roman", serif';
}

function resolveBaseFontPt(archetype: CanonicalArchetypeId, bulletCount: number): number {
  if (archetype === 'americas_letter' && bulletCount > 14) return 9.3;
  return 10;
}

function complianceLines(vault: AnswerVault, archetype: CanonicalArchetypeId): string[] {
  const policy = CV_ARCHETYPES[archetype];
  const rows: string[] = [];
  if (policy.complianceStripFields.includes('workRights') && vault.workAuthorizationSummary) {
    rows.push(`Work rights: ${vault.workAuthorizationSummary}`);
  }
  if (policy.complianceStripFields.includes('noticePeriod') && vault.noticePeriodLabel) {
    rows.push(`Notice period: ${vault.noticePeriodLabel}`);
  }
  if (policy.complianceStripFields.includes('cefrLanguages') && vault.cefrLanguagesSummary) {
    rows.push(`Languages: ${vault.cefrLanguagesSummary}`);
  }
  if (policy.complianceStripFields.includes('nationalityOptional') && vault.optionalNationality) {
    rows.push(`Nationality: ${vault.optionalNationality}`);
  }
  if (policy.complianceStripFields.includes('visaStatus') && vault.requireSponsorshipDefault) {
    rows.push('Visa: Sponsorship required');
  }
  return rows;
}

function contactLine(baseCv: BaseCvProfile, vault: AnswerVault): string {
  const bits = [
    baseCv.location,
    vault.linkedinUrl || undefined,
    vault.githubUrl || undefined,
    vault.portfolioUrl || undefined,
  ].filter(Boolean);
  return bits.join(' · ');
}

type ArchetypePolicy = (typeof CV_ARCHETYPES)[CanonicalArchetypeId];

function latexComplianceMarkup(vault: AnswerVault, archetype: CanonicalArchetypeId): string {
  return complianceLines(vault, archetype)
    .map((line) => `\\textbf{${escapeLatex(line)}}\\\\\n`)
    .join('');
}

function latexSkillsSections(
  packet: RestitchedCvPacket,
  policy: ArchetypePolicy,
): { skillsBlock: string; skillsBottom: string } {
  const skillsSection = `\\section{Skills}\n${escapeLatex(packet.reorderedSkills.join(', '))}\n\n`;
  const skillsBlock = policy.skillsPosition === 'top' ? skillsSection : '';
  const skillsBottom = policy.skillsPosition === 'bottom' ? skillsSection : '';
  return { skillsBlock, skillsBottom };
}

function latexSummarySection(
  packet: RestitchedCvPacket,
  policy: ArchetypePolicy,
  heading: string,
): string {
  if (!policy.showSummary || !packet.tailoredSummary) return '';
  return `\\section{${heading}}\n${escapeLatex(packet.tailoredSummary)}\n\n`;
}

function latexNoticeLine(vault: AnswerVault, policy: ArchetypePolicy): string {
  if (!vault.noticePeriodLabel || policy.complianceStripFields.includes('noticePeriod')) {
    return '';
  }
  return `\\textbf{Notice Period:} ${escapeLatex(vault.noticePeriodLabel)}\\\\\n`;
}

function latexExperienceBlocks(baseCv: BaseCvProfile, packet: RestitchedCvPacket): string {
  return baseCv.experiences
    .map((exp) => {
      const bullets = exp.bullets
        .map((b) => `  \\item ${escapeLatex(rewrittenBullet(b, packet))}`)
        .join('\n');
      return (
        `\\textbf{${escapeLatex(exp.roleTitle)}} — ${escapeLatex(exp.company)} ` +
        `(${escapeLatex(exp.period)})\\\\\n\\begin{itemize}\n${bullets}\n\\end{itemize}\n`
      );
    })
    .join('\n');
}

function printHtmlStylesheet(page: string, stack: string, fontPt: number): string {
  return (
    `@page { size: ${page}; margin: 13mm 14mm; }` +
    `body { font-family: ${stack}; font-size: ${fontPt}pt; line-height: 1.38; color: #111827; margin: 0; }` +
    `.sheet { max-width: 210mm; margin-inline: auto; }` +
    `header { border-block-end: 1.5px solid #111; padding-block-end: 8px; margin-block-end: 10px; display: flex; gap: 12px; }` +
    `h1 { font-size: 18pt; margin: 0; } h2 { font-size: 9.4pt; text-transform: uppercase; margin-block: 8px 4px; }` +
    `.strip { font-size: 8.4pt; background: #f3f4f6; padding: 3px 7px; border-radius: 3px; }` +
    `.photo { width: 70px; height: 86px; border: 1px solid #d1d5db; font-size: 7.5pt; display:flex; align-items:center; justify-content:center; }` +
    `.role { display:flex; justify-content:space-between; font-weight:700; }` +
    `.co { font-style: italic; color:#4b5563; margin-block-end: 3px; } ul { margin: 0; padding-inline-start: 16px; }`
  );
}

function printHtmlExperience(baseCv: BaseCvProfile, packet: RestitchedCvPacket): string {
  return baseCv.experiences
    .map((expRow) => {
      const items = expRow.bullets
        .map((b) => `<li>${rewrittenBullet(b, packet)}</li>`)
        .join('');
      return `<article class="exp"><div class="role"><strong>${expRow.roleTitle}</strong><span>${expRow.period}</span></div>` +
        `<div class="co">${expRow.company} — ${expRow.location}</div><ul>${items}</ul></article>`;
    })
    .join('');
}

export function compileLatexCv(input: CvCompilerInput): string {
  const policy = CV_ARCHETYPES[input.archetype];
  const paper = policy.paperSize === 'letter' ? 'letterpaper' : 'a4paper';
  const heading = escapeLatex(policy.summaryHeading);
  const compliance = latexComplianceMarkup(input.vault, input.archetype);
  const { skillsBlock, skillsBottom } = latexSkillsSections(input.packet, policy);
  const summary = latexSummarySection(input.packet, policy, heading);
  const notice = latexNoticeLine(input.vault, policy);
  const expBlocks = latexExperienceBlocks(input.baseCv, input.packet);
  const referees = policy.showReferees ? '\\section{Referees}\nAvailable upon request.\n\n' : '';
  return [
    `\\documentclass[${paper},10pt]{article}`,
    '\\usepackage[empty]{fullpage}',
    '\\usepackage{enumitem}',
    '\\usepackage[hidelinks]{hyperref}',
    '\\begin{document}',
    `{\\LARGE ${escapeLatex(input.baseCv.fullName)}}\\\\`,
    `{\\large ${escapeLatex(input.packet.tailoredHeadline)}}\\\\`,
    `${escapeLatex(contactLine(input.baseCv, input.vault))}\\\\`,
    compliance, notice, skillsBlock, summary,
    '\\section{Experience}', expBlocks, skillsBottom,
    '\\section{Education}', escapeLatex(input.baseCv.education), referees,
    '\\end{document}',
  ].join('\n');
}

export function compilePrintHtmlCv(input: CvCompilerInput): string {
  const policy = CV_ARCHETYPES[input.archetype];
  const fontPt = resolveBaseFontPt(input.archetype, countBullets(input.baseCv));
  const stack = fontStack(input.theme);
  const page = policy.paperSize === 'letter' ? 'letter' : 'A4';
  const comp = complianceLines(input.vault, input.archetype);
  const complianceHtml = comp.length ? `<div class="strip">${comp.join(' · ')}</div>` : '';
  const photo = input.vault.showPhotoPlaceholder && policy.allowPhoto ? '<div class="photo">Photo slot</div>' : '';
  const summary = policy.showSummary && input.packet.tailoredSummary
    ? `<section><h2>${policy.summaryHeading}</h2><p>${input.packet.tailoredSummary}</p></section>`
    : '';
  const skills = `<section><h2>Skills</h2><p>${input.packet.reorderedSkills.join(' · ')}</p></section>`;
  const exp = printHtmlExperience(input.baseCv, input.packet);
  const refs = policy.showReferees ? '<section><h2>Referees</h2><p>Available upon request.</p></section>' : '';
  const skillsTop = policy.skillsPosition === 'top' ? skills : '';
  const skillsBottom = policy.skillsPosition === 'bottom' ? skills : '';
  const css = printHtmlStylesheet(page, stack, fontPt);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${css}</style></head><body>` +
    `<main class="sheet"><header><div><h1>${input.baseCv.fullName}</h1><p>${input.packet.tailoredHeadline}</p>` +
    `<p>${contactLine(input.baseCv, input.vault)}</p>${complianceHtml}</div>${photo}</header>${skillsTop}${summary}` +
    `<section><h2>Experience</h2>${exp}</section>${skillsBottom}<section><h2>Education</h2><p>${input.baseCv.education}</p></section>${refs}</main></body></html>`;
}

export function compileMarkdownCv(input: CvCompilerInput): string {
  const policy = CV_ARCHETYPES[input.archetype];
  const lines = [
    `# ${input.baseCv.fullName}`,
    `## ${input.packet.tailoredHeadline}`,
    contactLine(input.baseCv, input.vault),
    ...complianceLines(input.vault, input.archetype),
  ];
  if (policy.showSummary) lines.push(`### ${policy.summaryHeading}`, input.packet.tailoredSummary);
  lines.push('### Skills', input.packet.reorderedSkills.join(', '), '### Experience');
  for (const exp of input.baseCv.experiences) {
    lines.push(`**${exp.roleTitle} — ${exp.company}** (${exp.period})`);
    for (const b of exp.bullets) lines.push(`- ${rewrittenBullet(b, input.packet)}`);
  }
  lines.push('### Education', input.baseCv.education);
  if (policy.showReferees) lines.push('### Referees', 'Available upon request.');
  return lines.join('\n');
}