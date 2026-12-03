import type { DocxResumePayload, DocxSection } from '@ja/core/server/docx';
import type { AppliedApplication, BaseCvProfile, CountryPackId } from '@ja/core/types';

function inferPack(location: string): CountryPackId {
  const l = location.toLowerCase();
  if (l.includes('uk') || l.includes('london')) return 'uk';
  if (l.includes('berlin') || l.includes('germany') || l.includes('munich')) return 'de_dach';
  if (l.includes('amsterdam') || l.includes('netherlands') || l.includes('paris')) return 'nl_eu';
  if (l.includes('singapore')) return 'sg_apac';
  if (l.includes('sydney') || l.includes('melbourne') || l.includes('australia')) return 'au';
  if (l.includes('india') || l.includes('bengaluru')) return 'in';
  if (l.includes('dubai') || l.includes('uae')) return 'gulf_mena';
  return 'us';
}

function buildExperienceEntries(baseCv: BaseCvProfile, rewrites: Map<string, string>): DocxSection['entries'] {
  return baseCv.experiences.map((exp) => ({
    title: `${exp.roleTitle} — ${exp.company}`,
    subtitle: exp.location,
    meta: exp.period,
    paragraphs: [],
    bullets: exp.bullets.map((b) => rewrites.get(b) ?? b),
  }));
}

export function buildTailoredDocxPayload(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  pack?: CountryPackId,
): DocxResumePayload {
  const packet = app.restitchedPacket;
  const rewrites = new Map(packet.bulletDiffs.map((d) => [d.originalBullet, d.restitchedBullet]));
  const sections: DocxSection[] = [
    { key: 'summary', heading: 'Professional Summary', paragraphs: [packet.tailoredHeadline, packet.tailoredSummary], entries: [] },
    { key: 'skills', heading: 'Core Technical Skills', paragraphs: [packet.reorderedSkills.join(' · ')], entries: [] },
    { key: 'experience', heading: 'Experience', paragraphs: [], entries: buildExperienceEntries(baseCv, rewrites) },
    { key: 'education', heading: 'Education', paragraphs: [baseCv.education], entries: [] },
  ];
  return {
    country_pack: pack ?? inferPack(app.location),
    contact: { full_name: baseCv.fullName, email: 'candidate@jobsautopilot.co', phone: '+1 (000) 000-0000', location: baseCv.location },
    sections,
  };
}
