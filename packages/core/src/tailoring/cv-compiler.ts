import type { CanonicalArchetypeId } from '../country/archetype-resolver';
import type { BaseCvProfile, ProfileLoop, RestitchedCvPacket } from '../types/autopilot';
import type { AnswerVault, CvArchetypeId, CvVisualTheme } from '../types/studio-v3';
import { buildCanonicalCvDocument, type CanonicalCvDocument } from './cv-document';
import { compileLatexCvFromDoc, escapeLatex } from './latex-compiler';
import { compilePrintHtmlCvFromDoc, escapeHtml } from './print-html-compiler';

export interface CvCompilerInput {
  readonly baseCv: BaseCvProfile;
  readonly loop: ProfileLoop;
  readonly packet: RestitchedCvPacket;
  readonly archetype: CanonicalArchetypeId;
  readonly theme: CvVisualTheme;
  readonly vault: AnswerVault;
}

export { compileLatexCvFromDoc, escapeLatex, compilePrintHtmlCvFromDoc, escapeHtml };

type CompilerSource = CanonicalCvDocument | CvCompilerInput | BaseCvProfile;

function isCanonicalDoc(source: CompilerSource): source is CanonicalCvDocument {
  return 'policy' in source && 'skillGroups' in source;
}

function isCompilerInput(source: CompilerSource): source is CvCompilerInput {
  return 'baseCv' in source && 'packet' in source;
}

function toCanonicalDoc(
  source: CompilerSource,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): CanonicalCvDocument {
  if (isCanonicalDoc(source)) return source;
  if (isCompilerInput(source)) {
    return buildCanonicalCvDocument({
      baseCv: source.baseCv,
      packet: source.packet,
      archetype: source.archetype,
      theme: source.theme,
      vault: source.vault,
    });
  }
  return buildCanonicalCvDocument({
    baseCv: source,
    ...(packet ? { packet } : {}),
    ...(archetype ? { archetype } : {}),
    ...(theme ? { theme } : {}),
    ...(vault ? { vault } : {}),
  });
}

function normalizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function markdownContactLine(doc: CanonicalCvDocument): string {
  const { contact } = doc;
  const parts: string[] = [contact.location];
  if (contact.phone) parts.push(contact.phone);
  if (contact.email) parts.push(`[${contact.email}](mailto:${contact.email})`);
  if (contact.linkedinUrl) parts.push(`[LinkedIn](${normalizeHttpUrl(contact.linkedinUrl)})`);
  if (contact.githubUrl) parts.push(`[GitHub](${normalizeHttpUrl(contact.githubUrl)})`);
  if (contact.portfolioUrl) parts.push(`[Portfolio](${normalizeHttpUrl(contact.portfolioUrl)})`);
  return parts.join(' · ');
}

function markdownSkillsSection(doc: CanonicalCvDocument): string {
  if (doc.skillGroups.length === 0) return '';
  const rows = doc.skillGroups.map((g) => `- **${g.category}:** ${g.skills.join(', ')}`).join('\n');
  return `## Skills\n${rows}`;
}

function markdownExperienceSection(doc: CanonicalCvDocument): string {
  const blocks = doc.experiences.map((exp) => {
    const bullets = exp.bullets.map((b) => `- ${b}`).join('\n');
    return [`### ${exp.roleTitle} — ${exp.company}`, `*${exp.location} · ${exp.period}*`, bullets]
      .filter(Boolean)
      .join('\n');
  });
  return ['## Experience', ...blocks].join('\n\n');
}

/** Compiles a CanonicalCvDocument into clean ATS-friendly Markdown. */
export function compileMarkdownCvFromDoc(doc: CanonicalCvDocument): string {
  const header = [`# ${doc.contact.fullName}`, `**${doc.contact.headline}**`, markdownContactLine(doc)];
  if (doc.complianceItems.length > 0) header.push(doc.complianceItems.join(' · '));
  const skills = markdownSkillsSection(doc);
  const sections = [
    header.join('\n'),
    doc.summary ? `## ${doc.summaryHeading}\n${doc.summary}` : '',
    doc.skillsPosition === 'top' ? skills : '',
    markdownExperienceSection(doc),
    doc.skillsPosition === 'bottom' ? skills : '',
    `## Education\n${doc.education}`,
    doc.languages.length > 0 ? `## Languages\n${doc.languages.join(' · ')}` : '',
    doc.refereesText ? `## Referees\n${doc.refereesText}` : '',
  ].filter(Boolean);
  return sections.join('\n\n');
}

/** Compiles LaTeX (.tex) from CanonicalCvDocument, CvCompilerInput, or BaseCvProfile. */
export function compileLatexCv(doc: CanonicalCvDocument): string;
export function compileLatexCv(input: CvCompilerInput): string;
export function compileLatexCv(
  baseCv: BaseCvProfile,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string;
export function compileLatexCv(
  source: CompilerSource,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string {
  return compileLatexCvFromDoc(toCanonicalDoc(source, packet, archetype, theme, vault));
}

/** Compiles Print HTML from CanonicalCvDocument, CvCompilerInput, or BaseCvProfile. */
export function compilePrintHtmlCv(doc: CanonicalCvDocument): string;
export function compilePrintHtmlCv(input: CvCompilerInput): string;
export function compilePrintHtmlCv(
  baseCv: BaseCvProfile,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string;
export function compilePrintHtmlCv(
  source: CompilerSource,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string {
  return compilePrintHtmlCvFromDoc(toCanonicalDoc(source, packet, archetype, theme, vault));
}

/** Compiles Markdown (.md) from CanonicalCvDocument, CvCompilerInput, or BaseCvProfile. */
export function compileMarkdownCv(doc: CanonicalCvDocument): string;
export function compileMarkdownCv(input: CvCompilerInput): string;
export function compileMarkdownCv(
  baseCv: BaseCvProfile,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string;
export function compileMarkdownCv(
  source: CompilerSource,
  packet?: RestitchedCvPacket,
  archetype?: CvArchetypeId,
  theme?: CvVisualTheme,
  vault?: AnswerVault,
): string {
  return compileMarkdownCvFromDoc(toCanonicalDoc(source, packet, archetype, theme, vault));
}
