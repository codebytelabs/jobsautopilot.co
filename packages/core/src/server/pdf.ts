import { PDFDocument } from 'pdf-lib';
import { CV_ARCHETYPES } from '../country/archetype-resolver';
import type { DocxEntry, DocxResumePayload, DocxSection } from '../docx/generator';
import {
  buildCanonicalCvDocument,
  resolveVisualTheme,
  type CanonicalCvContact,
  type CanonicalCvDocument,
  type CanonicalCvExperience,
  type PageDensity,
} from '../tailoring/cv-document';
import { compileCustomTypstForTheme, compileRenderCvYaml } from '../tailoring/rendercv-yaml';
import { categorizeSkills, type SkillCategoryGroup } from '../tailoring/skill-categorizer';
import type { BaseCvProfile } from '../types/autopilot';
import type { CvVisualTheme } from '../types/studio-v3';
import { normalizePdfText, resolveFonts, type PdfCursor } from './pdf-layout';
import { getThemeMargins, renderCanonicalDocument } from './pdf-themes';
import { compileRenderCvSandbox, tryRenderCvSandbox, type RenderCvSandboxResult } from './rendercv-client';

export type TailoredDocxPayload = DocxResumePayload;

export type PdfExportRenderer = 'rendercv-typst' | 'pdf-lib-fontkit';

export interface PdfExportResult {
  readonly buffer: Uint8Array;
  readonly pageCount: number;
  readonly renderer: PdfExportRenderer;
}

export interface PdfExportOptions {
  readonly paperSize?: 'letter' | 'A4';
  readonly theme?: CvVisualTheme | string;
  readonly pageDensity?: PageDensity;
  readonly useSandbox?: boolean;
  readonly sandboxRenderer?: (doc: CanonicalCvDocument) => Promise<Uint8Array | null>;
}

const PAPER_DIMENSIONS: Record<'letter' | 'A4', readonly [number, number]> = {
  letter: [612, 792],
  A4: [595.28, 841.89],
};

function isCanonicalDocument(input: unknown): input is CanonicalCvDocument {
  if (typeof input !== 'object' || input === null) return false;
  const obj = input as { contact?: unknown };
  return typeof obj.contact === 'object' && obj.contact !== null && 'fullName' in obj.contact;
}

function isBaseCvLike(input: unknown): input is Partial<BaseCvProfile> & { readonly fullName: string } {
  return typeof input === 'object' && input !== null && 'fullName' in input && !('contact' in input) && !('sections' in input);
}

function baseCvLikeToCanonical(
  raw: Partial<BaseCvProfile> & { readonly fullName: string },
  options: PdfExportOptions,
): CanonicalCvDocument {
  const baseCv: BaseCvProfile = {
    fullName: raw.fullName,
    headline: raw.headline ?? '',
    location: raw.location ?? '',
    ...(raw.email ? { email: raw.email } : {}),
    ...(raw.phone ? { phone: raw.phone } : {}),
    ...(raw.linkedinUrl ? { linkedinUrl: raw.linkedinUrl } : {}),
    ...(raw.githubUrl ? { githubUrl: raw.githubUrl } : {}),
    ...(raw.portfolioUrl ? { portfolioUrl: raw.portfolioUrl } : {}),
    summary: raw.summary ?? '',
    skills: raw.skills ?? [],
    education: raw.education ?? '',
    languages: raw.languages ?? [],
    experiences: (raw.experiences ?? []).map((e, i) => ({
      id: e.id || `exp-${i + 1}`, roleTitle: e.roleTitle, company: e.company,
      location: e.location ?? '', period: e.period ?? '', bullets: e.bullets ?? [],
    })),
    sourceFileName: raw.sourceFileName ?? 'resume.pdf',
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    ...(raw.v2 ? { v2: raw.v2 } : {}),
  };
  return buildCanonicalCvDocument({
    baseCv,
    ...(options.theme ? { theme: options.theme } : {}),
    ...(options.pageDensity ? { pageDensity: options.pageDensity } : {}),
  });
}

function parseContactMeta(raw: string): {
  readonly location: string; readonly linkedinUrl?: string; readonly githubUrl?: string; readonly portfolioUrl?: string;
} {
  const parts = raw.split(/\s*(?:\u00b7|\|)\s*/).map((p) => p.trim()).filter(Boolean);
  let linkedinUrl: string | undefined;
  let githubUrl: string | undefined;
  let portfolioUrl: string | undefined;
  const locParts: string[] = [];
  for (const part of parts) {
    const low = part.toLowerCase();
    if (low.includes('linkedin.com')) linkedinUrl = part;
    else if (low.includes('github.com')) githubUrl = part;
    else if (/^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,}\/)/i.test(part)) portfolioUrl = part;
    else locParts.push(part);
  }
  return {
    location: locParts.join(' \u00b7 '),
    ...(linkedinUrl ? { linkedinUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(portfolioUrl ? { portfolioUrl } : {}),
  };
}

function parseSkillLines(paragraphs: readonly string[]): SkillCategoryGroup[] {
  const groups: SkillCategoryGroup[] = [];
  const flat: string[] = [];
  for (const p of paragraphs) {
    const colonIdx = p.indexOf(':');
    if (colonIdx > 0 && colonIdx < 32) {
      const category = p.slice(0, colonIdx).trim();
      const items = p.slice(colonIdx + 1).split(',').map((s) => s.trim()).filter(Boolean);
      if (items.length > 0) { groups.push({ category, skills: items }); continue; }
    }
    flat.push(...p.split(/[|,]/).map((s) => s.trim()).filter(Boolean));
  }
  return groups.length > 0 ? groups : categorizeSkills(flat);
}

function parseExperienceEntry(entry: DocxEntry, idx: number): CanonicalCvExperience {
  const subParts = (entry.subtitle ?? '').split(/\s+\u00b7\s+/);
  const company = entry.company ?? subParts[0]?.trim() ?? '';
  const location = entry.location ?? subParts.slice(1).join(' \u00b7 ').trim();
  return {
    id: `exp-${idx + 1}`, roleTitle: entry.title, company, location,
    period: entry.period ?? entry.meta ?? '', bullets: [...entry.bullets, ...entry.paragraphs],
  };
}

function buildCanonicalContact(contact: Partial<DocxResumePayload['contact']> | undefined): CanonicalCvContact {
  const meta = parseContactMeta(contact?.location ?? '');
  const email = (contact?.email ?? '').trim();
  const phone = (contact?.phone ?? '').trim();
  const linkedin = contact?.linkedinUrl ?? meta.linkedinUrl;
  const github = contact?.githubUrl ?? meta.githubUrl;
  const portfolio = contact?.portfolioUrl ?? meta.portfolioUrl;
  return {
    fullName: contact?.full_name ?? 'Candidate',
    headline: contact?.headline ?? '',
    location: meta.location,
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(linkedin ? { linkedinUrl: linkedin } : {}),
    ...(github ? { githubUrl: github } : {}),
    ...(portfolio ? { portfolioUrl: portfolio } : {}),
  };
}

function mapDocxOptionalSections(
  findSec: (keys: readonly string[]) => DocxSection | undefined,
): Pick<CanonicalCvDocument, 'certifications' | 'projects' | 'awards' | 'publications' | 'languages' | 'refereesText'> {
  const certSec = findSec(['certifications']);
  const projSec = findSec(['projects']);
  const awardSec = findSec(['awards']);
  const pubSec = findSec(['publications']);
  const langSec = findSec(['languages']);
  const refSec = findSec(['referees']);
  return {
    ...(certSec?.entries.length ? {
      certifications: certSec.entries.map((e, i) => ({
        id: `cert-${i + 1}`, name: e.title, ...(e.subtitle ? { issuer: e.subtitle } : {}),
        ...(e.meta ? { date: e.meta } : {}), ...(e.url ? { url: e.url } : {}),
      })),
    } : {}),
    ...(projSec?.entries.length ? {
      projects: projSec.entries.map((e, i) => ({
        id: `proj-${i + 1}`, name: e.title, ...(e.subtitle ? { role: e.subtitle } : {}),
        ...(e.meta ? { date: e.meta } : {}), ...(e.url ? { url: e.url } : {}),
        highlights: [...e.bullets, ...e.paragraphs],
      })),
    } : {}),
    ...(awardSec?.entries.length ? {
      awards: awardSec.entries.map((e, i) => ({
        id: `award-${i + 1}`, title: e.title, ...(e.subtitle ? { issuer: e.subtitle } : {}),
        ...(e.meta ? { date: e.meta } : {}),
      })),
    } : {}),
    ...(pubSec?.entries.length ? {
      publications: pubSec.entries.map((e, i) => ({
        id: `pub-${i + 1}`, title: e.title, ...(e.subtitle ? { venue: e.subtitle } : {}),
        ...(e.meta ? { date: e.meta } : {}), ...(e.url ? { url: e.url } : {}),
      })),
    } : {}),
    languages: langSec ? langSec.paragraphs.flatMap((p) => p.split(/\s*[·|,]\s*/)).filter(Boolean) : [],
    ...(refSec && refSec.paragraphs.length > 0 ? { refereesText: refSec.paragraphs.join(' ') } : {}),
  };
}

function docxPayloadToCanonical(payload: DocxResumePayload, options: PdfExportOptions): CanonicalCvDocument {
  const sections = payload.sections ?? [];
  const findSec = (keys: readonly string[]) => sections.find((s) => keys.includes(s.key));
  const summarySec = findSec(['summary']);
  const skillsSec = findSec(['skills']);
  const expSec = findSec(['experience', 'employment']);
  const eduSec = findSec(['education']);
  const skillsIdx = sections.findIndex((s) => s.key === 'skills');
  const expIdx = sections.findIndex((s) => s.key === 'experience' || s.key === 'employment');
  const skillGroups = skillsSec?.skillGroups?.length
    ? skillsSec.skillGroups.map((g) => ({ category: g.category, skills: [...g.skills] }))
    : skillsSec ? parseSkillLines(skillsSec.paragraphs) : [];
  const countryPack = payload.country_pack ?? 'us';
  const paperSize = options.paperSize ?? (countryPack === 'us' ? 'letter' : 'A4');
  const policy = paperSize === 'letter' ? CV_ARCHETYPES.americas_letter : CV_ARCHETYPES.global_universal_a4;
  return {
    archetype: policy.id, policy, theme: resolveVisualTheme(options.theme ?? payload.theme), paperSize,
    ...(options.pageDensity ? { pageDensity: options.pageDensity } : {}),
    countryPack, rtl: payload.rtl ?? countryPack === 'gulf_mena',
    contact: buildCanonicalContact(payload.contact), complianceItems: [], showPhotoSlot: false,
    summaryHeading: summarySec?.heading ?? policy.summaryHeading,
    ...(summarySec && summarySec.paragraphs.length > 0 ? { summary: summarySec.paragraphs.join(' ') } : {}),
    skillsPosition: payload.skills_position ?? (skillsIdx !== -1 && (expIdx === -1 || skillsIdx < expIdx) ? 'top' : 'bottom'),
    skills: skillGroups.flatMap((g) => g.skills), skillGroups,
    experiences: (expSec?.entries ?? []).map(parseExperienceEntry),
    education: eduSec ? [...eduSec.paragraphs, ...eduSec.entries.map((e) => e.title)].join(' ') : '',
    ...mapDocxOptionalSections(findSec),
  };
}

function resolveTargetPages(doc: CanonicalCvDocument): number | undefined {
  if (doc.pageDensity === '1_page_compact') return 1;
  if (doc.pageDensity === '2_page_balanced') return 2;
  if (doc.pageDensity === 'auto' || !doc.pageDensity) return doc.experiences.length >= 4 ? 2 : 1;
  return undefined;
}

async function countPdfPages(bytes: Uint8Array): Promise<number> {
  try {
    const loaded = await PDFDocument.load(bytes);
    return Math.max(1, loaded.getPageCount());
  } catch {
    return 1;
  }
}

async function trySandboxBridge(doc: CanonicalCvDocument, options: PdfExportOptions): Promise<RenderCvSandboxResult | null> {
  if (options.useSandbox === false) return null;
  if (options.sandboxRenderer) {
    const bytes = await options.sandboxRenderer(doc);
    if (!bytes) return null;
    return { pdfBytes: bytes, pageCount: await countPdfPages(bytes), renderer: 'rendercv-typst' };
  }
  try {
    const typstSource = compileCustomTypstForTheme(doc);
    if (typstSource && process.env.RENDERCV_SANDBOX_URL?.trim()) {
      const targetPages = resolveTargetPages(doc);
      const customRes = await compileRenderCvSandbox({
        kind: 'typst', typstSource, paperSize: doc.paperSize,
        ...(targetPages !== undefined ? { targetPages } : {}),
      });
      if (customRes) return customRes;
    }
    const yaml = compileRenderCvYaml(doc);
    const bytes = await tryRenderCvSandbox(yaml, doc.paperSize);
    if (!bytes) return null;
    return { pdfBytes: bytes, pageCount: await countPdfPages(bytes), renderer: 'rendercv-typst' };
  } catch {
    return null;
  }
}

/** Renders a CV to PDF with metadata `{ buffer, pageCount, renderer }` (Typst sandbox or standalone pdf-lib + fontkit). */
export async function renderPdfExportResult(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<PdfExportResult> {
  const baseDoc = isCanonicalDocument(input)
    ? input
    : isBaseCvLike(input)
      ? baseCvLikeToCanonical(input, options)
      : docxPayloadToCanonical(input, options);
  const docModel: CanonicalCvDocument = {
    ...baseDoc,
    theme: resolveVisualTheme(options.theme ?? baseDoc.theme),
    paperSize: options.paperSize ?? baseDoc.paperSize,
    ...(options.pageDensity ? { pageDensity: options.pageDensity } : {}),
  };
  const sandboxResult = await trySandboxBridge(docModel, options);
  if (sandboxResult) {
    return { buffer: sandboxResult.pdfBytes, pageCount: sandboxResult.pageCount, renderer: sandboxResult.renderer };
  }
  const [width, height] = PAPER_DIMENSIONS[docModel.paperSize];
  const { marginX, marginY } = getThemeMargins(docModel.theme, docModel.pageDensity);
  const pdf = await PDFDocument.create();
  const fonts = await resolveFonts(pdf, docModel.theme);
  pdf.setTitle(normalizePdfText(docModel.contact.fullName, fonts.regular, fonts.hasCustomFont) || 'Resume');
  const page = pdf.addPage([width, height]);
  const cursor: PdfCursor = { doc: pdf, page, y: height - marginY, width, height, marginX, marginY, fonts };
  renderCanonicalDocument(cursor, docModel, docModel.pageDensity);
  const buffer = await pdf.save();
  return { buffer, pageCount: pdf.getPageCount(), renderer: 'pdf-lib-fontkit' };
}

export async function generateCvPdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  return (await renderPdfExportResult(input, options)).buffer;
}

export async function generatePdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  return generateCvPdfBuffer(input, options);
}

export {
  generateCoverLetterPdfBuffer,
  renderCoverLetterPdf,
  type CoverLetterPdfInput,
  type CoverLetterPdfResult,
} from './cover-letter-pdf';

export {
  verifyExportedPdfAts,
  type PdfAtsVerificationResult,
  type PdfAtsVerifyOptions,
} from './pdf-ats-verifier';
