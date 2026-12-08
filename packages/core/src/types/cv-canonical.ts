import { z } from 'zod';

export const CvLocationSchema = z.object({ city: z.string(), region: z.string(), country: z.string(), raw: z.string() });
export type CvLocation = z.infer<typeof CvLocationSchema>;

export const CvContactLinkKindSchema = z.enum(['linkedin', 'github', 'portfolio', 'scholar', 'x', 'other']);
export type CvContactLinkKind = z.infer<typeof CvContactLinkKindSchema>;

export const CvContactLinkSchema = z.object({ id: z.string().min(1), label: z.string(), kind: CvContactLinkKindSchema, url: z.string() });
export type CvContactLink = z.infer<typeof CvContactLinkSchema>;

export const CvSkillCategorySchema = z.object({ id: z.string().min(1), category: z.string().min(1), items: z.array(z.string()) });
export type CvSkillCategory = z.infer<typeof CvSkillCategorySchema>;

export const CvExperienceHighlightSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  category: z.string().optional(),
  sourceBlockId: z.string().optional(),
});
export type CvExperienceHighlight = z.infer<typeof CvExperienceHighlightSchema>;

export const CvExperienceSubProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().optional(),
  period: z.string().optional(),
  bullets: z.array(z.string().min(1)),
});
export type CvExperienceSubProject = z.infer<typeof CvExperienceSubProjectSchema>;

export const CvExperienceV2Schema = z.object({
  id: z.string().min(1),
  roleTitle: z.string(),
  company: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  isCurrent: z.boolean(),
  periodRaw: z.string(),
  location: z.string(),
  employmentType: z.string(),
  companySummary: z.string(),
  highlights: z.array(CvExperienceHighlightSchema),
  subProjects: z.array(CvExperienceSubProjectSchema).optional(),
});
export type CvExperienceV2 = z.infer<typeof CvExperienceV2Schema>;

export const CvEducationV2Schema = z.object({
  id: z.string().min(1),
  institution: z.string(),
  degree: z.string(),
  fieldOfStudy: z.string(),
  location: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  gpa: z.string().optional(),
  highlights: z.array(z.string()),
});
export type CvEducationV2 = z.infer<typeof CvEducationV2Schema>;

export const CvCertificationV2Schema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  issuer: z.string().optional(),
  date: z.string().optional(),
  credentialId: z.string().optional(),
  url: z.string().optional(),
});
export type CvCertificationV2 = z.infer<typeof CvCertificationV2Schema>;

export const CvProjectV2Schema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().optional(),
  date: z.string().optional(),
  url: z.string().optional(),
  highlights: z.array(z.string()),
});
export type CvProjectV2 = z.infer<typeof CvProjectV2Schema>;

export const CvAwardV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  issuer: z.string().optional(),
  date: z.string().optional(),
  summary: z.string().optional(),
});
export type CvAwardV2 = z.infer<typeof CvAwardV2Schema>;

export const CvLanguageV2Schema = z.object({ id: z.string().min(1), name: z.string().min(1), proficiency: z.string().optional() });
export type CvLanguageV2 = z.infer<typeof CvLanguageV2Schema>;

export const CvPublicationV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  venue: z.string().optional(),
  date: z.string().optional(),
  authors: z.string().optional(),
  url: z.string().optional(),
});
export type CvPublicationV2 = z.infer<typeof CvPublicationV2Schema>;

export const CvCustomSectionV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  items: z.array(
    z.object({ id: z.string().min(1), heading: z.string().optional(), subheading: z.string().optional(), date: z.string().optional(), text: z.string() }),
  ),
});
export type CvCustomSectionV2 = z.infer<typeof CvCustomSectionV2Schema>;

export const CvExtractionTierSchema = z.enum(['tier1', 'tier2', 'manual']);
export type CvExtractionTier = z.infer<typeof CvExtractionTierSchema>;

export const CvExtractionAuditSchema = z.object({
  sourceFileName: z.string(),
  tierUsed: CvExtractionTierSchema,
  rawWordCount: z.number().int().nonnegative(),
  mappedWordCount: z.number().int().nonnegative(),
  coverageRatio: z.number().min(0).max(1),
  unmappedBlocks: z.array(z.object({ id: z.string().min(1), text: z.string(), guessedSection: z.string().optional() })),
  warnings: z.array(z.string()),
});
export type CvExtractionAudit = z.infer<typeof CvExtractionAuditSchema>;

export const CvProfileV2Schema = z.object({
  schemaVersion: z.literal('2.0'),
  identity: z.object({ fullName: z.string(), headline: z.string(), location: CvLocationSchema, workAuthorization: z.string() }),
  contact: z.object({ email: z.string(), phone: z.string(), links: z.array(CvContactLinkSchema) }),
  summary: z.string(),
  skillCategories: z.array(CvSkillCategorySchema),
  experiences: z.array(CvExperienceV2Schema),
  education: z.array(CvEducationV2Schema),
  certifications: z.array(CvCertificationV2Schema),
  projects: z.array(CvProjectV2Schema),
  awards: z.array(CvAwardV2Schema),
  languages: z.array(CvLanguageV2Schema),
  publications: z.array(CvPublicationV2Schema),
  customSections: z.array(CvCustomSectionV2Schema),
  extractionAudit: CvExtractionAuditSchema,
});
export type CvProfileV2 = z.infer<typeof CvProfileV2Schema>;
export type CvIdentity = CvProfileV2['identity'];
export type CvContact = CvProfileV2['contact'];
export type CvCustomSectionItemV2 = CvCustomSectionV2['items'][number];
export type CvUnmappedBlock = CvExtractionAudit['unmappedBlocks'][number];

export interface LegacyBaseCvExperience { id: string; roleTitle: string; company: string; period: string; location: string; bullets: string[]; }
export interface LegacyBaseCvProfile {
  fullName: string;
  headline: string;
  location: string;
  email?: string | undefined;
  phone?: string | undefined;
  linkedinUrl?: string | undefined;
  githubUrl?: string | undefined;
  portfolioUrl?: string | undefined;
  summary: string;
  skills: string[];
  education: string;
  languages: string[];
  experiences: LegacyBaseCvExperience[];
  sourceFileName: string;
  updatedAt: string;
  v2?: CvProfileV2 | undefined;
}

export function createEmptyCvProfileV2(sourceFileName = ''): CvProfileV2 {
  return {
    schemaVersion: '2.0',
    identity: { fullName: '', headline: '', location: { city: '', region: '', country: '', raw: '' }, workAuthorization: '' },
    contact: { email: '', phone: '', links: [] },
    summary: '',
    skillCategories: [],
    experiences: [],
    education: [],
    certifications: [],
    projects: [],
    awards: [],
    languages: [],
    publications: [],
    customSections: [],
    extractionAudit: { sourceFileName, tierUsed: 'manual', rawWordCount: 0, mappedWordCount: 0, coverageRatio: 1, unmappedBlocks: [], warnings: [] },
  };
}

function parseLegacyLocation(rawLocation: string): CvLocation {
  const raw = rawLocation.trim();
  if (!raw) return { city: '', region: '', country: '', raw: '' };
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 1) return { city: parts[0] ?? '', region: '', country: '', raw };
  if (parts.length === 2) return { city: parts[0] ?? '', region: '', country: parts[1] ?? '', raw };
  return { city: parts[0] ?? '', region: parts[1] ?? '', country: parts.slice(2).join(', '), raw };
}

function parseLegacyPeriod(periodRaw: string): { startDate: string; endDate: string; isCurrent: boolean } {
  const trimmed = periodRaw.trim();
  if (!trimmed) return { startDate: '', endDate: '', isCurrent: false };
  const parts = trimmed.split(/\s*(?:-|–|—|\bto\b)\s*/i).filter(Boolean);
  const startDate = parts[0] ?? '';
  const endDate = parts.length > 1 ? parts.slice(1).join(' - ') : '';
  return { startDate, endDate, isCurrent: /\b(present|current|now|ongoing|heute|actuel)\b/i.test(endDate || trimmed) };
}

function parseLegacyLanguage(raw: string, index: number): CvLanguageV2 {
  const match = raw.trim().match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  return match?.[1] && match[2]
    ? { id: `lang_${index + 1}`, name: match[1].trim(), proficiency: match[2].trim() }
    : { id: `lang_${index + 1}`, name: raw.trim() };
}

function buildLegacyContactLinks(baseCv: LegacyBaseCvProfile): CvContactLink[] {
  const pairs: Array<[string, string, CvContactLinkKind, string | undefined]> = [
    ['link_linkedin', 'LinkedIn', 'linkedin', baseCv.linkedinUrl],
    ['link_github', 'GitHub', 'github', baseCv.githubUrl],
    ['link_portfolio', 'Portfolio', 'portfolio', baseCv.portfolioUrl],
  ];
  return pairs.flatMap(([id, label, kind, url]) => (url?.trim() ? [{ id, label, kind, url: url.trim() }] : []));
}

function upgradeLegacyExperience(exp: LegacyBaseCvExperience): CvExperienceV2 {
  const period = parseLegacyPeriod(exp.period);
  const highlights = exp.bullets.map((b) => b.trim()).filter(Boolean).map((text, idx) => ({ id: `${exp.id}_h_${idx + 1}`, text }));
  return {
    id: exp.id, roleTitle: exp.roleTitle, company: exp.company, startDate: period.startDate, endDate: period.endDate,
    isCurrent: period.isCurrent, periodRaw: exp.period, location: exp.location, employmentType: '', companySummary: '', highlights,
  };
}

function countLegacyWords(baseCv: LegacyBaseCvProfile): number {
  const chunks = [
    baseCv.fullName, baseCv.headline, baseCv.location, baseCv.summary, baseCv.education,
    ...baseCv.skills, ...baseCv.languages,
    ...baseCv.experiences.flatMap((e) => [e.roleTitle, e.company, e.period, e.location, ...e.bullets]),
  ];
  return chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

export function upgradeBaseCvToV2(baseCv: LegacyBaseCvProfile): CvProfileV2 {
  if (baseCv.v2) {
    const parsed = CvProfileV2Schema.safeParse(baseCv.v2);
    if (parsed.success) return parsed.data;
  }
  const skills = baseCv.skills.map((s) => s.trim()).filter(Boolean);
  const edu = baseCv.education.trim();
  const words = countLegacyWords(baseCv);
  return {
    ...createEmptyCvProfileV2(baseCv.sourceFileName),
    identity: { fullName: baseCv.fullName, headline: baseCv.headline, location: parseLegacyLocation(baseCv.location), workAuthorization: '' },
    contact: { email: baseCv.email?.trim() ?? '', phone: baseCv.phone?.trim() ?? '', links: buildLegacyContactLinks(baseCv) },
    summary: baseCv.summary,
    skillCategories: skills.length > 0 ? [{ id: 'skills_core', category: 'Core Skills', items: skills }] : [],
    experiences: baseCv.experiences.map(upgradeLegacyExperience),
    education: edu ? [{ id: 'edu_1', institution: edu, degree: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', highlights: [] }] : [],
    languages: baseCv.languages.map((l) => l.trim()).filter(Boolean).map(parseLegacyLanguage),
    extractionAudit: { sourceFileName: baseCv.sourceFileName, tierUsed: 'manual', rawWordCount: words, mappedWordCount: words, coverageRatio: 1, unmappedBlocks: [], warnings: [] },
  };
}

function flattenUniqueSkills(categories: readonly CvSkillCategory[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const cat of categories) {
    for (const raw of cat.items) {
      const item = raw.trim();
      const key = item.toLowerCase();
      if (item && !seen.has(key)) { seen.add(key); result.push(item); }
    }
  }
  return result;
}

function formatV2EducationSummary(education: readonly CvEducationV2[]): string {
  return education.map((edu) => {
    const degree = [edu.degree.trim(), edu.fieldOfStudy.trim()].filter(Boolean).join(' in ');
    const main = [degree, edu.institution.trim()].filter(Boolean).join(', ');
    const period = [edu.startDate.trim(), edu.endDate.trim()].filter(Boolean).join(' - ');
    return !main ? period : period ? `${main} (${period})` : main;
  }).filter(Boolean).join('; ');
}

function projectExperienceToLegacy(exp: CvExperienceV2): LegacyBaseCvExperience {
  const subBullets = exp.subProjects?.flatMap((sp) => sp.bullets) ?? [];
  const rawBullets = [...exp.highlights.map((h) => h.text), ...subBullets].map((b) => b.trim()).filter(Boolean);
  const bullets = rawBullets.length > 0 ? rawBullets : [exp.companySummary.trim() || exp.roleTitle.trim() || 'Experience details in canonical profile'];
  const period = exp.periodRaw.trim() || [exp.startDate.trim(), exp.endDate.trim() || (exp.isCurrent ? 'Present' : '')].filter(Boolean).join(' - ') || 'Unspecified';
  return { id: exp.id, roleTitle: exp.roleTitle.trim() || 'Role', company: exp.company.trim() || 'Company', period, location: exp.location.trim() || 'Unspecified', bullets };
}

function formatLocationRaw(loc: CvLocation): string {
  return loc.raw.trim() || [loc.city.trim(), loc.region.trim(), loc.country.trim()].filter(Boolean).join(', ');
}

function findContactLinkUrl(links: readonly CvContactLink[], kind: CvContactLinkKind): string | undefined {
  return links.find((l) => l.kind === kind && l.url.trim().length > 0)?.url.trim();
}

export function projectV2ToLegacyBaseCv(v2: CvProfileV2, updatedAt = new Date().toISOString()): LegacyBaseCvProfile {
  const email = v2.contact.email.trim();
  const phone = v2.contact.phone.trim();
  const linkedinUrl = findContactLinkUrl(v2.contact.links, 'linkedin');
  const githubUrl = findContactLinkUrl(v2.contact.links, 'github');
  const portfolioUrl = findContactLinkUrl(v2.contact.links, 'portfolio');
  return {
    fullName: v2.identity.fullName,
    headline: v2.identity.headline,
    location: formatLocationRaw(v2.identity.location),
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(linkedinUrl ? { linkedinUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(portfolioUrl ? { portfolioUrl } : {}),
    summary: v2.summary,
    skills: flattenUniqueSkills(v2.skillCategories),
    education: formatV2EducationSummary(v2.education),
    languages: v2.languages.map((l) => (l.proficiency?.trim() ? `${l.name.trim()} (${l.proficiency.trim()})` : l.name.trim())).filter(Boolean),
    experiences: v2.experiences.map(projectExperienceToLegacy),
    sourceFileName: v2.extractionAudit.sourceFileName,
    updatedAt,
    v2,
  };
}
