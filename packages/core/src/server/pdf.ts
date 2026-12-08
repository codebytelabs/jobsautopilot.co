import { PDFDocument } from 'pdf-lib';
import { CV_ARCHETYPES } from '../country/archetype-resolver';
import type { DocxEntry, DocxResumePayload } from '../docx/generator';
import type { CanonicalCvDocument, CanonicalCvExperience } from '../tailoring/cv-document';
import { compileRenderCvYaml } from '../tailoring/rendercv-yaml';
import { categorizeSkills, type SkillCategoryGroup } from '../tailoring/skill-categorizer';
import type { CvVisualTheme } from '../types/studio-v3';
import { resolveFonts, sanitizeWinAnsi, type PdfCursor } from './pdf-layout';
import { getThemeMargins, renderCanonicalDocument } from './pdf-themes';
import { tryRenderCvSandbox } from './rendercv-client';

export type TailoredDocxPayload = DocxResumePayload;

export interface PdfExportOptions {
  readonly paperSize?: 'letter' | 'A4';
  readonly theme?: CvVisualTheme;
  readonly useSandbox?: boolean;
  readonly sandboxRenderer?: (doc: CanonicalCvDocument) => Promise<Uint8Array | null>;
}

const PAPER_DIMENSIONS: Record<'letter' | 'A4', readonly [number, number]> = {
  letter: [612, 792],
  A4: [595.28, 841.89],
};

function isCanonicalDocument(input: CanonicalCvDocument | DocxResumePayload): input is CanonicalCvDocument {
  return 'contact' in input && 'fullName' in input.contact;
}

function parseContactMeta(raw: string): {
  readonly location: string;
  readonly linkedinUrl?: string;
  readonly githubUrl?: string;
  readonly portfolioUrl?: string;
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
  const company = subParts[0]?.trim() ?? '';
  const location = subParts.slice(1).join(' \u00b7 ').trim();
  return {
    id: `exp-${idx + 1}`,
    roleTitle: entry.title,
    company,
    location,
    period: entry.meta ?? '',
    bullets: [...entry.bullets, ...entry.paragraphs],
  };
}

function docxPayloadToCanonical(payload: DocxResumePayload, options: PdfExportOptions): CanonicalCvDocument {
  const meta = parseContactMeta(payload.contact.location);
  const findSec = (keys: readonly string[]) => payload.sections.find((s) => keys.includes(s.key));
  const summarySec = findSec(['summary']);
  const skillsSec = findSec(['skills']);
  const expSec = findSec(['experience', 'employment']);
  const eduSec = findSec(['education']);
  const refSec = findSec(['referees']);
  const skillsIdx = payload.sections.findIndex((s) => s.key === 'skills');
  const expIdx = payload.sections.findIndex((s) => s.key === 'experience' || s.key === 'employment');
  const skillGroups = skillsSec ? parseSkillLines(skillsSec.paragraphs) : [];
  const email = (payload.contact.email ?? '').trim();
  const phone = (payload.contact.phone ?? '').trim();
  const paperSize = options.paperSize ?? (payload.country_pack === 'us' ? 'letter' : 'A4');
  const policy = paperSize === 'letter' ? CV_ARCHETYPES.americas_letter : CV_ARCHETYPES.global_universal_a4;
  return {
    archetype: policy.id, policy, theme: options.theme ?? 'classic_engineering', paperSize,
    countryPack: payload.country_pack, rtl: payload.country_pack === 'gulf_mena',
    contact: { fullName: payload.contact.full_name, headline: '', ...meta, ...(email ? { email } : {}), ...(phone ? { phone } : {}) },
    complianceItems: [], showPhotoSlot: false, summaryHeading: summarySec?.heading ?? policy.summaryHeading,
    ...(summarySec && summarySec.paragraphs.length > 0 ? { summary: summarySec.paragraphs.join(' ') } : {}),
    skillsPosition: skillsIdx !== -1 && (expIdx === -1 || skillsIdx < expIdx) ? 'top' : 'bottom',
    skills: skillGroups.flatMap((g) => g.skills), skillGroups,
    experiences: (expSec?.entries ?? []).map(parseExperienceEntry),
    education: eduSec ? [...eduSec.paragraphs, ...eduSec.entries.map((e) => e.title)].join(' ') : '',
    languages: [], ...(refSec && refSec.paragraphs.length > 0 ? { refereesText: refSec.paragraphs.join(' ') } : {}),
  };
}

async function trySandboxBridge(doc: CanonicalCvDocument, options: PdfExportOptions): Promise<Uint8Array | null> {
  if (options.useSandbox === false) return null;
  if (options.sandboxRenderer) return options.sandboxRenderer(doc);
  try {
    const yaml = compileRenderCvYaml(doc);
    return await tryRenderCvSandbox(yaml, doc.paperSize);
  } catch {
    return null;
  }
}

export async function generateCvPdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  const baseDoc = isCanonicalDocument(input) ? input : docxPayloadToCanonical(input, options);
  const docModel: CanonicalCvDocument = {
    ...baseDoc,
    theme: options.theme ?? baseDoc.theme,
    paperSize: options.paperSize ?? baseDoc.paperSize,
  };
  const sandboxBytes = await trySandboxBridge(docModel, options);
  if (sandboxBytes) return sandboxBytes;
  const [width, height] = PAPER_DIMENSIONS[docModel.paperSize];
  const { marginX, marginY } = getThemeMargins(docModel.theme);
  const pdf = await PDFDocument.create();
  pdf.setTitle(sanitizeWinAnsi(docModel.contact.fullName) || 'Resume');
  const fonts = await resolveFonts(pdf, docModel.theme);
  const page = pdf.addPage([width, height]);
  const cursor: PdfCursor = { doc: pdf, page, y: height - marginY, width, height, marginX, marginY, fonts };
  renderCanonicalDocument(cursor, docModel);
  return pdf.save();
}

export async function generatePdfBuffer(
  input: CanonicalCvDocument | DocxResumePayload,
  options: PdfExportOptions = {},
): Promise<Uint8Array> {
  return generateCvPdfBuffer(input, options);
}
