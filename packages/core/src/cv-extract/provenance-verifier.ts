import {
  CvProfileV2Schema,
  type CvAwardV2,
  type CvCertificationV2,
  type CvEducationV2,
  type CvExperienceHighlight,
  type CvExperienceV2,
  type CvExtractionTier,
  type CvLanguageV2,
  type CvLocation,
  type CvProfileV2,
  type CvProjectV2,
  type CvPublicationV2,
  type CvSkillCategory,
} from '../types/cv-canonical';
import type { CvProfileV2Dto } from './types';
import {
  buildSource,
  findSweHallucination,
  findUnverifiedNumbers,
  foldText,
  hasEntityMatch,
  hasVerifiedYears,
  isPhoneVerified,
  isUrlVerified,
  STOP_WORDS,
  SWE_GUARDS,
  tokenize,
  type NormalizedSource,
} from './provenance-matchers';

function verifyHighlightText(text: string, src: NormalizedSource, warnings: string[]): boolean {
  const swe = findSweHallucination(text, src.rawText);
  if (swe) { warnings.push(`Stripped bullet containing unverified phrase "${swe}".`); return false; }
  const badNums = findUnverifiedNumbers(text, src);
  if (badNums.length > 0) { warnings.push(`Stripped bullet with unverified number(s): ${badNums.join(', ')}.`); return false; }
  const tokens = tokenize(text).filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  if (tokens.length >= 4) {
    const hits = tokens.filter((t) => src.rawTokens.has(t) || src.rawFolded.includes(t)).length;
    if (hits / tokens.length < 0.35) { warnings.push('Stripped bullet lacking source provenance.'); return false; }
  }
  return true;
}

function verifySkills(categories: readonly CvSkillCategory[], src: NormalizedSource, warnings: string[]): CvSkillCategory[] {
  const out: CvSkillCategory[] = [];
  for (const cat of categories) {
    const items = cat.items.filter((item) => {
      if (!item.trim()) return false;
      const swe = findSweHallucination(item, src.rawText);
      const guardOk = SWE_GUARDS.some((g) => g.pattern.test(item) && g.requireRe.test(src.rawText));
      if (swe || (!guardOk && !hasEntityMatch(item, src))) { warnings.push(`Stripped unverified skill: ${item}`); return false; }
      return true;
    });
    if (items.length > 0) out.push({ ...cat, items });
  }
  return out;
}

function sanitizeDateField(value: string, label: string, src: NormalizedSource, warnings: string[], fallback = ''): string {
  if (!value.trim() || hasVerifiedYears(value, src)) return value;
  warnings.push(`Cleared unverified ${label} date "${value}".`);
  return fallback && hasVerifiedYears(fallback, src) ? fallback : '';
}

function verifyExperience(
  exp: CvExperienceV2, src: NormalizedSource, warnings: string[], baseline?: readonly CvExperienceV2[],
): CvExperienceV2 | null {
  const companyBad = Boolean(exp.company.trim()) && (!hasEntityMatch(exp.company, src) || Boolean(findSweHallucination(exp.company, src.rawText)));
  const roleBad = Boolean(exp.roleTitle.trim()) && (!hasEntityMatch(exp.roleTitle, src) || Boolean(findSweHallucination(exp.roleTitle, src.rawText)));
  if ((companyBad && roleBad) || (companyBad && !exp.roleTitle.trim()) || (roleBad && !exp.company.trim())) {
    warnings.push(`Removed unverified experience: ${exp.roleTitle || 'Role'} at ${exp.company || 'Company'}.`);
    return null;
  }
  const matchBase = baseline?.find((b) => b.roleTitle && exp.roleTitle && foldText(b.roleTitle) === foldText(exp.roleTitle));
  let company = exp.company;
  if (companyBad) {
    warnings.push(`Reverted unverified company "${exp.company}".`);
    company = matchBase && hasEntityMatch(matchBase.company, src) ? matchBase.company : '';
  }
  let roleTitle = exp.roleTitle;
  if (roleBad) {
    warnings.push(`Stripped unverified role title "${exp.roleTitle}".`);
    roleTitle = '';
  }
  const highlights: CvExperienceHighlight[] = exp.highlights.filter((h) => verifyHighlightText(h.text, src, warnings));
  const subProjects = exp.subProjects?.map((sp) => ({ ...sp, bullets: sp.bullets.filter((b) => verifyHighlightText(b, src, warnings)) }))
    .filter((sp) => sp.bullets.length > 0);
  return {
    ...exp,
    roleTitle,
    company,
    startDate: sanitizeDateField(exp.startDate, 'start', src, warnings, matchBase?.startDate),
    endDate: sanitizeDateField(exp.endDate, 'end', src, warnings, matchBase?.endDate),
    periodRaw: sanitizeDateField(exp.periodRaw, 'period', src, warnings, matchBase?.periodRaw),
    highlights,
    ...(subProjects && subProjects.length > 0 ? { subProjects } : {}),
  };
}

function verifyIdentityAndContact(
  v2: CvProfileV2, src: NormalizedSource, warnings: string[], baseline?: CvProfileV2,
): Pick<CvProfileV2, 'identity' | 'contact' | 'summary'> {
  let email = v2.contact.email.trim();
  if (email && !src.rawLower.includes(email.toLowerCase())) {
    warnings.push(`Stripped unverified email "${email}".`);
    email = baseline?.contact.email && src.rawLower.includes(baseline.contact.email.toLowerCase()) ? baseline.contact.email : '';
  }
  let phone = v2.contact.phone.trim();
  if (phone && !isPhoneVerified(phone, src)) {
    warnings.push(`Stripped unverified phone "${phone}".`);
    phone = baseline?.contact.phone && isPhoneVerified(baseline.contact.phone, src) ? baseline.contact.phone : '';
  }
  const links = v2.contact.links.filter((l) => {
    if (isUrlVerified(l.url, src)) return true;
    warnings.push(`Removed unverified link "${l.url}".`);
    return false;
  });
  let headline = v2.identity.headline;
  const hSwe = findSweHallucination(headline, src.rawText);
  if (hSwe) {
    warnings.push(`Reverted headline containing unverified phrase "${hSwe}".`);
    headline = baseline?.identity.headline && !findSweHallucination(baseline.identity.headline, src.rawText) ? baseline.identity.headline : '';
  }
  let summary = v2.summary;
  const sSwe = findSweHallucination(summary, src.rawText);
  if (sSwe) {
    warnings.push(`Reverted summary containing unverified phrase "${sSwe}".`);
    summary = baseline?.summary && !findSweHallucination(baseline.summary, src.rawText) ? baseline.summary : '';
  }
  const workAuth = v2.identity.workAuthorization && !hasEntityMatch(v2.identity.workAuthorization, src)
    ? (warnings.push(`Stripped unverified work authorization "${v2.identity.workAuthorization}".`), '')
    : v2.identity.workAuthorization;
  return { identity: { ...v2.identity, headline, workAuthorization: workAuth }, contact: { email, phone, links }, summary };
}

function verifySecondaryCollections(v2: CvProfileV2, src: NormalizedSource, warnings: string[]): Pick<CvProfileV2, 'education' | 'certifications' | 'projects' | 'awards' | 'languages' | 'publications'> {
  const education: CvEducationV2[] = v2.education.filter((ed) => {
    const ok = hasEntityMatch(`${ed.degree} ${ed.institution}`, src) && !findSweHallucination(`${ed.degree} ${ed.institution}`, src.rawText);
    if (!ok) warnings.push(`Removed unverified education entry: ${ed.institution || ed.degree}.`);
    return ok;
  }).map((ed) => ({
    ...ed,
    startDate: sanitizeDateField(ed.startDate, 'education start', src, warnings),
    endDate: sanitizeDateField(ed.endDate, 'education end', src, warnings),
  }));
  const certifications: CvCertificationV2[] = v2.certifications.filter((c) => {
    const ok = hasEntityMatch(c.name, src) && !findSweHallucination(c.name, src.rawText) && (!c.date || hasVerifiedYears(c.date, src));
    if (!ok) warnings.push(`Stripped unverified certification: ${c.name}.`);
    return ok;
  });
  const projects: CvProjectV2[] = v2.projects.filter((p) => hasEntityMatch(p.name, src) && !findSweHallucination(p.name, src.rawText))
    .map((p) => ({ ...p, highlights: p.highlights.filter((b) => verifyHighlightText(b, src, warnings)) }));
  const awards: CvAwardV2[] = v2.awards.filter((a) => hasEntityMatch(a.title, src));
  const languages: CvLanguageV2[] = v2.languages.filter((l) => hasEntityMatch(l.name, src));
  const publications: CvPublicationV2[] = v2.publications.filter((p) => hasEntityMatch(p.title, src));
  return { education, certifications, projects, awards, languages, publications };
}

export function verifyExtractedCvProvenance(rawText: string, extractedV2: CvProfileV2, baselineV2?: CvProfileV2): CvProfileV2 {
  const src = buildSource(rawText);
  const warnings = [...extractedV2.extractionAudit.warnings];
  const header = verifyIdentityAndContact(extractedV2, src, warnings, baselineV2);
  const skillCategories = verifySkills(extractedV2.skillCategories, src, warnings);
  const experiences = extractedV2.experiences
    .map((e) => verifyExperience(e, src, warnings, baselineV2?.experiences))
    .filter((e): e is CvExperienceV2 => e !== null);
  const secondary = verifySecondaryCollections(extractedV2, src, warnings);
  const dedupedWarnings = [...new Set(warnings)];
  return {
    ...extractedV2,
    ...header,
    skillCategories,
    experiences,
    ...secondary,
    extractionAudit: { ...extractedV2.extractionAudit, warnings: dedupedWarnings },
  };
}

function splitLoc(raw: string): CvLocation {
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { city: '', region: '', country: '', raw: '' };
  if (parts.length === 1) return { city: parts[0] ?? '', region: '', country: '', raw };
  if (parts.length === 2) return { city: parts[0] ?? '', region: '', country: parts[1] ?? '', raw };
  return { city: parts[0] ?? '', region: parts[1] ?? '', country: parts.slice(2).join(', '), raw };
}

export function cvProfileDtoToCanonicalV2(dto: CvProfileV2Dto, tierUsed: CvExtractionTier = 'tier1'): CvProfileV2 {
  const links = [
    ...(dto.contact.linkedinUrl ? [{ id: 'link_li', label: 'LinkedIn', kind: 'linkedin' as const, url: dto.contact.linkedinUrl }] : []),
    ...(dto.contact.githubUrl ? [{ id: 'link_gh', label: 'GitHub', kind: 'github' as const, url: dto.contact.githubUrl }] : []),
    ...(dto.contact.portfolioUrl ? [{ id: 'link_pf', label: 'Portfolio', kind: 'portfolio' as const, url: dto.contact.portfolioUrl }] : []),
    ...dto.contact.otherLinks.map((l, i) => ({ id: `link_${i + 1}`, label: l.text || 'Link', kind: 'other' as const, url: l.url })),
  ];
  return CvProfileV2Schema.parse({
    schemaVersion: '2.0',
    identity: { fullName: dto.identity.fullName, headline: dto.identity.headline, location: splitLoc(dto.identity.location || dto.contact.location || ''), workAuthorization: dto.identity.workAuthorization ?? '' },
    contact: { email: dto.contact.email ?? '', phone: dto.contact.phone ?? '', links },
    summary: dto.summary,
    skillCategories: dto.skillCategories.length > 0
      ? dto.skillCategories.map((c, i) => ({ id: `skill_cat_${i + 1}`, category: c.category || 'Core Skills', items: c.skills }))
      : dto.skills.length > 0 ? [{ id: 'skill_cat_1', category: 'Core Skills', items: dto.skills }] : [],
    experiences: dto.experiences.map((e) => ({
      id: e.id, roleTitle: e.roleTitle, company: e.company, startDate: e.startDate ?? '', endDate: e.endDate ?? '',
      isCurrent: e.isCurrent ?? false, periodRaw: e.period, location: e.location, employmentType: '', companySummary: '',
      highlights: e.bullets.filter((b) => b.trim()).map((text, idx) => ({ id: `${e.id}_h_${idx + 1}`, text: text.trim() })),
    })),
    education: dto.education.map((ed) => ({ id: ed.id, institution: ed.institution, degree: ed.degree, fieldOfStudy: '', location: ed.location ?? '', startDate: ed.startDate ?? '', endDate: ed.endDate ?? '', highlights: ed.details ?? [] })),
    certifications: dto.certifications.map((c) => ({ id: c.id, name: c.name, ...(c.issuer ? { issuer: c.issuer } : {}), ...(c.date ? { date: c.date } : {}), ...(c.credentialUrl ? { url: c.credentialUrl } : {}) })),
    projects: dto.projects.map((p) => ({ id: p.id, name: p.name, ...(p.role ? { role: p.role } : {}), ...(p.period ? { date: p.period } : {}), ...(p.url ? { url: p.url } : {}), highlights: p.bullets })),
    awards: dto.awards.map((a) => ({ id: a.id, title: a.title, ...(a.issuer ? { issuer: a.issuer } : {}), ...(a.date ? { date: a.date } : {}) })),
    languages: dto.languages.map((l, i) => ({ id: `lang_${i + 1}`, name: l.language, ...(l.proficiency ? { proficiency: l.proficiency } : {}) })),
    publications: dto.publications.map((p) => ({ id: p.id, title: p.title, ...(p.venue ? { venue: p.venue } : {}), ...(p.date ? { date: p.date } : {}), ...(p.url ? { url: p.url } : {}) })),
    customSections: dto.customSections.map((s, i) => ({ id: `custom_${i + 1}`, title: s.title || 'Additional', items: s.items.map((text, j) => ({ id: `custom_${i + 1}_item_${j + 1}`, text })) })),
    extractionAudit: {
      sourceFileName: dto.sourceFileName, tierUsed, rawWordCount: dto.extractionAudit.rawWordCount,
      mappedWordCount: dto.extractionAudit.mappedWordCount, coverageRatio: dto.extractionAudit.coverageRatio,
      unmappedBlocks: dto.extractionAudit.unmappedBlocks.map((text, i) => ({ id: `unmapped_${i + 1}`, text })),
      warnings: [...dto.extractionAudit.warnings],
    },
  });
}
