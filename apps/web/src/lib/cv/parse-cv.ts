import type { BaseCvExperience, BaseCvProfile, ProfileLoop } from '@ja/core/types';
import {
  cvProfileDtoToCanonicalV2,
  parseCvTier1,
  type CvProfileV2Dto,
  type Tier0Extraction,
} from '../../../../../packages/core/src/cv-extract';
import { expandAdjacentJobProfiles } from '@ja/core/tailoring';

function mapEducationSummary(v2: CvProfileV2Dto): string {
  if (v2.education.length === 0) return '';
  return v2.education
    .map((ed) => [ed.degree, ed.institution, ed.period ? `(${ed.period})` : ''].filter(Boolean).join(' · '))
    .join('; ');
}

function mapExperiences(v2: CvProfileV2Dto): BaseCvExperience[] {
  const fallbackLoc = v2.identity.location || v2.contact.location || 'Unspecified';
  return v2.experiences.map((exp) => ({
    id: exp.id,
    roleTitle: exp.roleTitle || v2.identity.headline || 'Experience',
    company: exp.company || 'Direct / Independent',
    period: exp.period || 'Unspecified',
    location: exp.location || fallbackLoc,
    bullets: exp.bullets.length > 0 ? exp.bullets : [exp.roleTitle || v2.summary || 'Experience record'],
  }));
}

export function v2ToBaseCvProfile(v2: CvProfileV2Dto): BaseCvProfile {
  return {
    fullName: v2.identity.fullName,
    headline: v2.identity.headline,
    location: v2.identity.location || v2.contact.location || '',
    ...(v2.contact.email ? { email: v2.contact.email } : {}),
    ...(v2.contact.phone ? { phone: v2.contact.phone } : {}),
    ...(v2.contact.linkedinUrl ? { linkedinUrl: v2.contact.linkedinUrl } : {}),
    ...(v2.contact.githubUrl ? { githubUrl: v2.contact.githubUrl } : {}),
    ...(v2.contact.portfolioUrl ? { portfolioUrl: v2.contact.portfolioUrl } : {}),
    summary: v2.summary,
    skills: v2.skills,
    education: mapEducationSummary(v2),
    languages: v2.languages.map((l) => l.raw),
    experiences: mapExperiences(v2),
    sourceFileName: v2.sourceFileName,
    updatedAt: v2.updatedAt,
    v2: cvProfileDtoToCanonicalV2(v2, 'tier1'),
  };
}

export function parseCvProfileV2(input: Tier0Extraction | string, fileName: string): CvProfileV2Dto {
  return parseCvTier1(input, fileName);
}

export function parseResumeTextToBaseCv(
  rawText: string,
  fileName: string,
  tier0?: Tier0Extraction,
): BaseCvProfile {
  return v2ToBaseCvProfile(parseCvTier1(tier0 ?? rawText, fileName));
}

function inferPrimaryCountries(location: string): string[] {
  if (/singapore|\bsg\b/i.test(location)) return ['SG', 'Remote'];
  if (/london|\buk\b|united kingdom/i.test(location)) return ['UK', 'Remote'];
  if (/berlin|munich|germany/i.test(location)) return ['DE', 'Remote'];
  if (/new york|san francisco|\busa?\b/i.test(location)) return ['US', 'Remote'];
  return ['WORLDWIDE_REMOTE'];
}

export function suggestLoopsFromBaseCv(cv: BaseCvProfile): ProfileLoop[] {
  const primaryTitle = cv.headline || cv.experiences[0]?.roleTitle || 'Specialist';
  const roleTitles = [primaryTitle, cv.experiences[0]?.roleTitle ?? '']
    .filter((t, i, arr) => t.length > 0 && arr.indexOf(t) === i);
  const skills = cv.skills.slice(0, 6);
  const primary: ProfileLoop = {
    id: 'loop-primary',
    name: primaryTitle.slice(0, 42),
    roleTitles: roleTitles.length > 0 ? roleTitles : ['Specialist'],
    targetCountries: inferPrimaryCountries(cv.location),
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 140000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 8,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: skills.length > 0 ? skills : [primaryTitle],
    accentAngle: `${primaryTitle} leveraging ${cv.skills.slice(0, 3).join(', ') || 'domain expertise'}`,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
  const adjacent = expandAdjacentJobProfiles(cv, [primary]).slice(0, 1).map((loop) => ({
    ...loop,
    isActive: true,
    isSuggested: false,
  }));
  return [primary, ...adjacent];
}
