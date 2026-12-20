import { resolveCvArchetype, type CanonicalArchetypeId, type CvArchetypePolicy } from '@ja/core/country';
import {
  buildCanonicalCvDocument, computeCanonicalAtsScore, countBaseCvStructuralIssues,
  draftCoverAndRecruiterNote, evaluateCompiledCvAts, overlayToRestitchedPacket,
  restitchCvForJob, restitchCvForJobV2,
  type AtsEvaluation, type AtsKeywordCoverage, type CanonicalCvDocument, type CvCompilerInput, type PageDensity, type TailoredCvOverlay,
} from '@ja/core/tailoring';
import {
  upgradeBaseCvToV2, type AnswerVault, type AppliedApplication, type BaseCvProfile, type CvArchetypeId,
  type CvVisualTheme, type PortalJob, type ProfileLoop, type RestitchedBulletDiff, type RestitchedCvPacket,
  type StudioJobSnapshot,
} from '@ja/core/types';

export interface StudioDerived {
  baseCv: BaseCvProfile;
  exportBaseCv: BaseCvProfile;
  vault: AnswerVault;
  effectiveJob: PortalJob;
  packet: RestitchedCvPacket;
  overlay: TailoredCvOverlay;
  resolvedDensity: Exclude<PageDensity, 'auto'>;
  archetype: CvArchetypePolicy;
  canonicalDoc: CanonicalCvDocument;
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
  pageDensity?: PageDensity | undefined;
  aiPacket?: RestitchedCvPacket | undefined;
}

export function snapshotToStudioEdits(snapshot?: StudioJobSnapshot): JobStudioEdits {
  if (!snapshot) return { bulletOverrides: {}, hiddenBulletIds: new Set<string>() };
  return {
    ...(snapshot.summaryOverride !== undefined ? { summaryOverride: snapshot.summaryOverride } : {}),
    bulletOverrides: { ...snapshot.bulletOverrides },
    hiddenBulletIds: new Set(snapshot.hiddenBulletIds),
    ...(snapshot.pageDensity ? { pageDensity: snapshot.pageDensity } : {}),
    ...(snapshot.aiPacket ? { aiPacket: snapshot.aiPacket } : {}),
  };
}

export function studioEditsToSnapshot(
  jobId: string,
  edits: JobStudioEdits,
  theme: CvVisualTheme,
  archetype: CvArchetypeId,
): StudioJobSnapshot {
  return {
    jobId,
    ...(edits.summaryOverride !== undefined ? { summaryOverride: edits.summaryOverride } : {}),
    bulletOverrides: { ...edits.bulletOverrides },
    hiddenBulletIds: Array.from(edits.hiddenBulletIds),
    ...(edits.pageDensity ? { pageDensity: edits.pageDensity } : {}),
    visualTheme: theme,
    archetype,
    ...(edits.aiPacket ? { aiPacket: edits.aiPacket } : {}),
    updatedAt: new Date().toISOString(),
  };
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
    postedAgo: 'Preview', matchedLoopId: loop.id, matchScore: 0, matchReasons: ['No job selected yet — structural format check only'],
    requiredSkills: [], descriptionSummary: `Preview tailoring for ${loop.name}.`,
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

export function computeV2RestitchBundle(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  pageDensity: PageDensity,
  vault?: AnswerVault,
): { baseline: RestitchedCvPacket; overlay: TailoredCvOverlay } {
  const legacy = restitchCvForJob(baseCv, loop, job, vault ? { vault } : undefined);
  const v2 = upgradeBaseCvToV2(baseCv);
  const overlay = restitchCvForJobV2(v2, job, { loop, pageDensity, ...(vault ? { vault } : {}) });
  const v2Packet = overlayToRestitchedPacket(overlay);
  const baseline: RestitchedCvPacket = {
    ...v2Packet,
    tailoredHeadline: legacy.tailoredHeadline,
    tailoredSummary: baseCv.summary.trim() ? legacy.tailoredSummary : v2Packet.tailoredSummary,
    atsCompatibilityScore: legacy.atsCompatibilityScore,
  };
  return { baseline, overlay };
}

function filterExperiencesByVisibility(
  baseCv: BaseCvProfile,
  hidden: ReadonlySet<string> | undefined,
  overlay: TailoredCvOverlay,
): BaseCvProfile['experiences'] {
  const overlayHidden = new Set<string>();
  if (overlay.resolvedDensity === '1_page_compact') {
    for (const exp of overlay.experiences) {
      for (const b of exp.bullets) if (!b.visible) overlayHidden.add(b.highlightedOriginal);
    }
  }
  if ((!hidden || hidden.size === 0) && overlayHidden.size === 0) return baseCv.experiences;
  return baseCv.experiences
    .map((exp) => ({
      ...exp,
      bullets: exp.bullets.filter((text, idx) => !hidden?.has(`${exp.id}-b${idx}`) && !overlayHidden.has(text)),
    }))
    .filter((exp) => exp.bullets.length > 0);
}

export function applyStudioOverrides(
  baseCv: BaseCvProfile,
  baseline: RestitchedCvPacket,
  edits: JobStudioEdits | undefined,
  overlay?: TailoredCvOverlay,
): { exportBaseCv: BaseCvProfile; effectivePacket: RestitchedCvPacket } {
  const source = edits?.aiPacket ?? baseline;
  const experiences = overlay
    ? filterExperiencesByVisibility(baseCv, edits?.hiddenBulletIds, overlay)
    : baseCv.experiences;
  const exportBaseCv = experiences === baseCv.experiences ? baseCv : { ...baseCv, experiences };
  const tailoredSummary = edits?.summaryOverride?.trim() ? edits.summaryOverride : source.tailoredSummary;
  const bulletDiffs = mergeBulletDiffs(baseCv, source.bulletDiffs, edits?.bulletOverrides ?? {});
  return { exportBaseCv, effectivePacket: { ...source, tailoredSummary, bulletDiffs } };
}

export function extractKeywordCoverage(
  baseCv: BaseCvProfile,
  _packet: RestitchedCvPacket,
  job: PortalJob,
): { matchedKeywords: string[]; missingKeywords: string[] } {
  const skillSet = new Set(baseCv.skills.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const seen = new Set<string>();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const skill of job.requiredSkills) {
    const clean = skill.trim();
    const key = clean.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    (skillSet.has(key) ? matchedKeywords : missingKeywords).push(clean);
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
  effectiveJob: PortalJob, selectedArchetype: CvArchetypeId, theme: CvVisualTheme,
  vault: AnswerVault, pageDensity: PageDensity = 'auto', keywordCoverage?: AtsKeywordCoverage,
  scoringBaseCv?: BaseCvProfile,
): Pick<StudioDerived, 'archetype' | 'canonicalDoc' | 'compilerInput' | 'atsReport'> {
  const resolved = resolveCvArchetype(effectiveJob.countryCode, selectedArchetype);
  const archetypeId: CanonicalArchetypeId = resolved.id;
  const canonicalDoc = buildCanonicalCvDocument({ baseCv, packet, archetype: archetypeId, theme, pageDensity, vault });
  const compilerInput: CvCompilerInput = { baseCv, loop: activeLoop, packet, archetype: archetypeId, theme, vault };
  const evaluated = evaluateCompiledCvAts(compilerInput, keywordCoverage);
  const scoreCv = scoringBaseCv ?? baseCv;
  const canonicalScore = computeCanonicalAtsScore({
    expCount: scoreCv.experiences.length,
    totalRequiredCount: evaluated.totalKeywordCount ?? 0,
    matchedRequiredCount: evaluated.matchedKeywordCount ?? 0,
    failedStructuralCount: countBaseCvStructuralIssues(scoreCv, vault.linkedinUrl),
  });
  return { archetype: resolved, canonicalDoc, compilerInput, atsReport: { ...evaluated, score: canonicalScore } };
}

export function canonicalDocToJsonResume(doc: CanonicalCvDocument, baseCv: BaseCvProfile): Record<string, unknown> {
  const v2 = upgradeBaseCvToV2(baseCv);
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: doc.contact.fullName,
      label: doc.contact.headline,
      email: doc.contact.email ?? '',
      phone: doc.contact.phone ?? '',
      url: doc.contact.portfolioUrl ?? '',
      summary: doc.summary ?? baseCv.summary,
      location: { address: doc.contact.location },
      profiles: v2.contact.links.map((l) => ({ network: l.kind, username: l.label, url: l.url })),
    },
    work: doc.experiences.map((e) => ({ name: e.company, position: e.roleTitle, startDate: e.startDate ?? '', endDate: e.endDate ?? '', location: e.location, highlights: [...e.bullets] })),
    education: (doc.educationEntries ?? []).map((ed) => ({ institution: ed.institution, area: ed.fieldOfStudy ?? '', studyType: ed.degree, startDate: ed.startDate ?? '', endDate: ed.endDate ?? '', score: ed.gpa ?? '', courses: [...(ed.highlights ?? [])] })),
    skills: doc.skillGroups.map((g) => ({ name: g.category, keywords: [...g.skills] })),
    certificates: (doc.certifications ?? []).map((c) => ({ name: c.name, date: c.date ?? '', issuer: c.issuer ?? '', url: c.url ?? '' })),
    projects: (doc.projects ?? []).map((p) => ({ name: p.name, highlights: [...p.highlights], url: p.url ?? '' })),
    awards: (doc.awards ?? []).map((a) => ({ title: a.title, date: a.date ?? '', awarder: a.issuer ?? '', summary: a.summary ?? '' })),
    publications: (doc.publications ?? []).map((p) => ({ name: p.title, publisher: p.venue ?? '', releaseDate: p.date ?? '', url: p.url ?? '' })),
    languages: v2.languages.map((l) => ({ language: l.name, fluency: l.proficiency ?? '' })),
  };
}
