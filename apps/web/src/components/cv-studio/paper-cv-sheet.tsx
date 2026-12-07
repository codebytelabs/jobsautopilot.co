'use client';

import type { CvArchetypePolicy } from '@ja/core/country';
import type { AnswerVault, BaseCvProfile, CvVisualTheme, PortalJob, RestitchedCvPacket } from '@ja/core/types';
import { type ReactElement, type ReactNode } from 'react';

export interface PaperCvSheetProps {
  baseCv: BaseCvProfile;
  packet: RestitchedCvPacket;
  archetype: CvArchetypePolicy;
  theme: CvVisualTheme;
  vault: AnswerVault;
  job: PortalJob;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightTerms(text: string, keywords: readonly string[]): ReactNode {
  const tokens = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
  if (tokens.length === 0) return text;
  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  return parts.map((part, index) => {
    const hit = tokens.some((t) => t.toLowerCase() === part.toLowerCase());
    return hit ? (
      <mark key={`${part}-${index}`} className="rounded-sm bg-amber-100/90 px-0.5 text-inherit">
        {part}
      </mark>
    ) : (
      part
    );
  });
}

function complianceRows(vault: AnswerVault, archetype: CvArchetypePolicy): string[] {
  const rows: string[] = [];
  if (archetype.complianceStripFields.includes('workRights') && vault.workAuthorizationSummary) {
    rows.push(`Work rights: ${vault.workAuthorizationSummary}`);
  }
  if (archetype.complianceStripFields.includes('noticePeriod') && vault.noticePeriodLabel) {
    rows.push(`Notice period: ${vault.noticePeriodLabel}`);
  }
  if (archetype.complianceStripFields.includes('cefrLanguages') && vault.cefrLanguagesSummary) {
    rows.push(`Languages: ${vault.cefrLanguagesSummary}`);
  }
  return rows;
}

function headerNameClass(theme: CvVisualTheme): string {
  return theme === 'modern_minimal' || theme === 'executive_international'
    ? 'font-sans text-lg font-semibold tracking-tight text-zinc-900'
    : 'font-serif text-lg font-semibold tracking-tight text-zinc-900';
}

function RegionalPhotoSlot(): ReactElement {
  return (
    <div
      className="flex size-[4.5rem] shrink-0 items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-[9px] text-zinc-500"
      aria-label="Regional photo slot"
    >
      Photo slot
    </div>
  );
}

function SheetHeader({
  baseCv,
  packet,
  vault,
  archetype,
  theme,
}: {
  baseCv: BaseCvProfile;
  packet: RestitchedCvPacket;
  vault: AnswerVault;
  archetype: CvArchetypePolicy;
  theme: CvVisualTheme;
}): ReactElement {
  const strip = complianceRows(vault, archetype);
  const contact = [baseCv.location, vault.linkedinUrl, vault.githubUrl, vault.portfolioUrl].filter(Boolean).join(' · ');
  const showPhoto = archetype.allowPhoto && vault.showPhotoPlaceholder;
  return (
    <header className="border-b border-zinc-200 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={headerNameClass(theme)}>{baseCv.fullName}</p>
          <p className="mt-0.5 text-xs text-zinc-600">{packet.tailoredHeadline}</p>
          {contact ? <p className="mt-1 break-words text-[11px] text-zinc-500">{contact}</p> : null}
          {strip.length > 0 ? (
            <p className="mt-2 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10px] text-zinc-600">
              {strip.join(' · ')}
            </p>
          ) : null}
        </div>
        {showPhoto ? <RegionalPhotoSlot /> : null}
      </div>
    </header>
  );
}

function SkillsSection({
  skills,
  keywords,
}: {
  skills: readonly string[];
  keywords: readonly string[];
}): ReactElement {
  return (
    <section className="mt-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Technical Skills</h3>
      <p className="mt-1 text-xs leading-relaxed text-zinc-700">
        {skills.map((skill, index) => (
          <span key={skill}>
            {index > 0 ? ' · ' : null}
            {highlightTerms(skill, keywords)}
          </span>
        ))}
      </p>
    </section>
  );
}

function ExperienceSection({
  baseCv,
  packet,
  keywords,
}: {
  baseCv: BaseCvProfile;
  packet: RestitchedCvPacket;
  keywords: readonly string[];
}): ReactElement {
  const rewriteMap = new Map(packet.bulletDiffs.map((d) => [d.originalBullet, d.restitchedBullet]));
  return (
    <section className="mt-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Experience</h3>
      <ul className="mt-2 list-none space-y-3 ps-0">
        {baseCv.experiences.map((exp) => (
          <li key={exp.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold text-zinc-900">
              <span>{exp.roleTitle}</span>
              <span className="text-[10px] font-normal text-zinc-500">{exp.period}</span>
            </div>
            <p className="text-[11px] italic text-zinc-600">
              {exp.company} — {exp.location}
            </p>
            <ul className="mt-1 list-disc space-y-1 ps-4 text-xs leading-relaxed text-zinc-700">
              {exp.bullets.map((bullet) => (
                <li key={bullet}>{highlightTerms(rewriteMap.get(bullet) ?? bullet, keywords)}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaperCvMainSections({
  baseCv,
  packet,
  archetype,
  keywords,
}: {
  baseCv: BaseCvProfile;
  packet: RestitchedCvPacket;
  archetype: CvArchetypePolicy;
  keywords: readonly string[];
}): ReactElement {
  return (
    <>
      {archetype.skillsPosition === 'top' ? <SkillsSection skills={packet.reorderedSkills} keywords={keywords} /> : null}
      {archetype.showSummary ? (
        <section className="mt-3">
          <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">{archetype.summaryHeading}</h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-700">{packet.tailoredSummary}</p>
        </section>
      ) : null}
      <ExperienceSection baseCv={baseCv} packet={packet} keywords={keywords} />
      {archetype.skillsPosition === 'bottom' ? (
        <SkillsSection skills={packet.reorderedSkills} keywords={keywords} />
      ) : null}
      <section className="mt-3">
        <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Education</h3>
        <p className="mt-1 text-xs text-zinc-700">{baseCv.education}</p>
      </section>
      {archetype.showReferees ? (
        <p className="mt-3 text-[11px] text-zinc-600">Referees: Available upon request</p>
      ) : null}
    </>
  );
}

function sheetBodyClass(theme: CvVisualTheme): string {
  return theme === 'modern_minimal' || theme === 'executive_international'
    ? 'font-sans text-xs leading-relaxed'
    : 'font-serif text-xs leading-relaxed';
}

export function PaperCvSheet({
  baseCv,
  packet,
  archetype,
  theme,
  vault,
  job,
}: PaperCvSheetProps): ReactElement {
  const keywords = [
    ...new Set([...packet.bulletDiffs.flatMap((d) => d.matchedKeywords), ...job.requiredSkills]),
  ];
  const ratioClass = archetype.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';
  return (
    <div className={`${ratioClass} w-full max-w-full overflow-y-auto rounded-sm bg-white shadow-modal paper-sheet-shadow`}>
      <article
        className={`min-h-full rounded-sm border border-zinc-200 bg-white p-6 text-zinc-900 ${sheetBodyClass(theme)}`}
        aria-label={`Live CV sheet — ${archetype.label}`}
      >
        <SheetHeader baseCv={baseCv} packet={packet} vault={vault} archetype={archetype} theme={theme} />
        <PaperCvMainSections baseCv={baseCv} packet={packet} archetype={archetype} keywords={keywords} />
      </article>
    </div>
  );
}