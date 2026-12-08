import { resolveCvArchetype, type CvArchetypePolicy } from '@ja/core/country';
import {
  draftCoverAndRecruiterNote,
  evaluateCompiledCvAts,
  type AtsEvaluation,
  type CvCompilerInput,
} from '@ja/core/tailoring';
import type {
  AnswerVault, AppliedApplication, BaseCvProfile, CvArchetypeId,
  CvVisualTheme, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket,
} from '@ja/core/types';

export interface StudioDerived {
  baseCv: BaseCvProfile;
  exportBaseCv: BaseCvProfile;
  vault: AnswerVault;
  effectiveJob: PortalJob;
  packet: RestitchedCvPacket;
  archetype: CvArchetypePolicy;
  compilerInput: CvCompilerInput;
  atsReport: AtsEvaluation;
  coverDraft: ReturnType<typeof draftCoverAndRecruiterNote>;
  previewApplication: AppliedApplication;
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface JobStudioEdits {
  summaryOverride?: string | undefined;
  bulletOverrides: Record<string, string>;
  hiddenBulletIds: ReadonlySet<string>;
  aiPacket?: RestitchedCvPacket | undefined;
}

export function resolveStudioJob(jobs: PortalJob[], loop: ProfileLoop, selected: PortalJob | null): PortalJob {
  if (selected) return selected;
  const match = jobs.find((job) => job.matchedLoopId === loop.id) ?? jobs[0];
  if (match) return match;
  return {
    id: 'studio-preview', title: loop.roleTitles[0] ?? loop.name, company: 'Sample employer',
    location: loop.targetCountries[0] ?? 'Remote', countryCode: 'WW', workMode: loop.workModes[0] ?? 'remote',
    salaryLabel: 'Market rate', salaryMinUsd: loop.minSalaryUsd, atsProvider: 'Greenhouse',
    directAutoApplySupported: false, hasCaptchaOrLoginWall: false, visaFriendly: true, verifiedActive: true,
    postedAgo: 'Preview', matchedLoopId: loop.id, matchScore: 82, matchReasons: ['Profile loop alignment preview'],
    requiredSkills: loop.highlightedSkills.slice(0, 6), descriptionSummary: `Preview tailoring for ${loop.name}.`,
    sourceUrl: 'https://jobsautopilot.co/studio', status: 'discovered',
  };
}

function mergeBulletDiffs(
  baseCv: BaseCvProfile,
  diffs: readonly RestitchedBulletDiff[],
  overrides: Record<string, string>,
): RestitchedBulletDiff[] {
  const seen = new Set(diffs.map((d) => d.id));
  const next = diffs.map((d) => (overrides[d.id] !== undefined ? { ...d, restitchedBullet: overrides[d.id]! } : d));
  for (const exp of baseCv.experiences) {
    exp.bullets.forEach((bullet, index) => {
      const id = `${exp.id}-b${index}`;
      const edited = overrides[id];
      if (edited !== undefined && !seen.has(id)) {
        next.push({
          id, experienceLabel: `${exp.roleTitle} · ${exp.company}`, originalBullet: bullet,
          restitchedBullet: edited, matchedKeywords: [], groundedFactLabel: `Base CV · ${exp.company}`,
        });
      }
    });
  }
  return next;
}

export function applyStudioOverrides(
  baseCv: BaseCvProfile,
  baseline: RestitchedCvPacket,
  edits: JobStudioEdits | undefined,
): { exportBaseCv: BaseCvProfile; effectivePacket: RestitchedCvPacket } {
  const source = edits?.aiPacket ?? baseline;
  const hidden = edits?.hiddenBulletIds;
  const experiences = hidden && hidden.size > 0
    ? baseCv.experiences
        .map((exp) => ({ ...exp, bullets: exp.bullets.filter((_, idx) => !hidden.has(`${exp.id}-b${idx}`)) }))
        .filter((exp) => exp.bullets.length > 0)
    : baseCv.experiences;
  const exportBaseCv = experiences === baseCv.experiences ? baseCv : { ...baseCv, experiences };
  const tailoredSummary = edits?.summaryOverride?.trim() ? edits.summaryOverride : source.tailoredSummary;
  const bulletDiffs = mergeBulletDiffs(baseCv, source.bulletDiffs, edits?.bulletOverrides ?? {});
  return { exportBaseCv, effectivePacket: { ...source, tailoredSummary, bulletDiffs } };
}

export function extractKeywordCoverage(
  baseCv: BaseCvProfile,
  packet: RestitchedCvPacket,
  job: PortalJob,
): { matchedKeywords: string[]; missingKeywords: string[] } {
  const skillSet = new Set(
    [...baseCv.skills, ...packet.reorderedSkills, ...packet.bulletDiffs.flatMap((d) => d.matchedKeywords)]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const skill of job.requiredSkills) {
    const clean = skill.trim();
    if (clean) (skillSet.has(clean.toLowerCase()) ? matchedKeywords : missingKeywords).push(clean);
  }
  return { matchedKeywords, missingKeywords };
}

export function buildPreviewApplication(
  activeLoop: ProfileLoop,
  effectiveJob: PortalJob,
  packet: RestitchedCvPacket,
): AppliedApplication {
  return {
    id: `preview-${effectiveJob.id}`, jobId: effectiveJob.id, loopId: activeLoop.id, loopName: activeLoop.name,
    company: effectiveJob.company, roleTitle: effectiveJob.title, location: effectiveJob.location,
    salaryLabel: effectiveJob.salaryLabel, atsProvider: effectiveJob.atsProvider, matchScore: effectiveJob.matchScore,
    stage: 'needs_1click' as const, appliedVia: 'browser_companion' as const, appliedAtLabel: 'Studio preview',
    latestNote: `Live studio preview for ${effectiveJob.company}.`, restitchedPacket: packet, interviewPrepPoints: [],
  };
}

export function buildCompilerBundle(
  baseCv: BaseCvProfile, activeLoop: ProfileLoop, packet: RestitchedCvPacket,
  effectiveJob: PortalJob, selectedArchetype: CvArchetypeId, theme: CvVisualTheme, vault: AnswerVault,
): Pick<StudioDerived, 'archetype' | 'compilerInput' | 'atsReport'> {
  const resolved = resolveCvArchetype(effectiveJob.countryCode, selectedArchetype);
  const compilerInput: CvCompilerInput = { baseCv, loop: activeLoop, packet, archetype: resolved.id, theme, vault };
  return { archetype: resolved, compilerInput, atsReport: evaluateCompiledCvAts(compilerInput) };
}
