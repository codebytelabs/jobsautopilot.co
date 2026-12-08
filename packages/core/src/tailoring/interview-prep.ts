import type { AppliedApplication, BaseCvExperience, BaseCvProfile, PortalJob } from '../types/autopilot';

export interface StarPromptCard {
  readonly id: string;
  readonly question: string;
  readonly groundedFactLabel: string;
  readonly verifiedBullet: string;
  readonly talkingPoints: readonly string[];
}

export interface DomainPrepQuestion {
  readonly question: string;
  readonly focusSkill: string;
  readonly gapWarning: boolean;
}

export interface InterviewPrepDossier {
  readonly applicationId: string;
  readonly company: string;
  readonly roleTitle: string;
  readonly behavioralCards: readonly StarPromptCard[];
  readonly domainQuestions: readonly DomainPrepQuestion[];
  readonly questionsToAsk: readonly string[];
}

interface RankedBullet { readonly exp: BaseCvExperience; readonly bullet: string; readonly score: number }

const STAR_PROMPTS: readonly ((company: string, role: string) => string)[] = [
  (company, role) => `Tell me about a time you owned an end-to-end technical initiative relevant to ${role} at ${company}.`,
  (company) => `Describe a high-stakes reliability, latency, or architecture trade-off you led that applies directly to ${company}.`,
  (_company, role) => `Walk through a complex system delivery where you navigated production constraints relevant to ${role}.`,
  (company) => `Share an example of collaborating across teams to turn ambiguity into measurable engineering impact for ${company}.`,
];

const FALLBACK_SKILLS = ['System Architecture', 'Production Reliability', 'API Design', 'Observability'] as const;

function normalizeSkillSet(skills: readonly string[]): Set<string> {
  return new Set(skills.map((s) => s.trim().toLowerCase()).filter(Boolean));
}

function rankVerifiedBullets(baseCv: BaseCvProfile, app: AppliedApplication, job?: PortalJob | null): RankedBullet[] {
  const diffOriginals = new Set(app.restitchedPacket.bulletDiffs.map((d) => d.originalBullet.trim()));
  const tokens = normalizeSkillSet([...app.restitchedPacket.reorderedSkills.slice(0, 6), ...(job?.requiredSkills ?? [])]);
  const ranked: RankedBullet[] = [];
  for (const exp of baseCv.experiences) {
    for (const bullet of exp.bullets) {
      const lower = bullet.toLowerCase();
      let score = diffOriginals.has(bullet.trim()) ? 5 : 0;
      for (const token of tokens) if (lower.includes(token)) score += 1;
      if (/\d/.test(bullet)) score += 0.25;
      ranked.push({ exp, bullet, score });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

function buildBehavioralCards(baseCv: BaseCvProfile, app: AppliedApplication, job?: PortalJob | null): StarPromptCard[] {
  const ranked = rankVerifiedBullets(baseCv, app, job);
  const fallback: RankedBullet = {
    exp: { id: 'base', roleTitle: baseCv.headline, company: baseCv.location, period: 'Verified Profile', location: baseCv.location, bullets: [baseCv.summary] },
    bullet: baseCv.summary,
    score: 0,
  };
  const pool = ranked.length > 0 ? ranked : [fallback];
  return STAR_PROMPTS.map((buildPrompt, idx) => {
    const entry = pool[idx % pool.length]!;
    const factId = `F-${String(idx + 1).padStart(3, '0')}`;
    return {
      id: `star-${idx + 1}`,
      question: buildPrompt(app.company, app.roleTitle),
      groundedFactLabel: `${factId} · ${entry.exp.company} (${entry.exp.period})`,
      verifiedBullet: entry.bullet,
      talkingPoints: [
        `Situation & Task: Frame the problem context as ${entry.exp.roleTitle} at ${entry.exp.company} (${entry.exp.period}).`,
        `Action: Explain the concrete engineering choices you drove at ${entry.exp.company} without embellishing scope.`,
        `Result & Fit: Anchor to your verified Base CV fact above and tie it to ${app.roleTitle} at ${app.company}.`,
      ],
    };
  });
}

function appendUniqueSkills(target: string[], seen: Set<string>, candidates: readonly string[], limit: number): void {
  for (const raw of candidates) {
    if (target.length >= limit) return;
    const skill = raw.trim();
    const key = skill.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    target.push(skill);
  }
}

function buildDomainQuestions(baseCv: BaseCvProfile, app: AppliedApplication, job?: PortalJob | null): DomainPrepQuestion[] {
  const owned = normalizeSkillSet(baseCv.skills);
  const required = job?.requiredSkills ?? [];
  const missing = required.filter((s) => !owned.has(s.trim().toLowerCase()));
  const matchedJob = required.filter((s) => owned.has(s.trim().toLowerCase()));
  const matchedDiffs = app.restitchedPacket.bulletDiffs.flatMap((d) => d.matchedKeywords);
  const chosen: string[] = [];
  const seen = new Set<string>();
  appendUniqueSkills(chosen, seen, missing, 2);
  appendUniqueSkills(chosen, seen, matchedJob, 4);
  appendUniqueSkills(chosen, seen, matchedDiffs, 4);
  appendUniqueSkills(chosen, seen, app.restitchedPacket.reorderedSkills, 4);
  appendUniqueSkills(chosen, seen, baseCv.skills, 4);
  appendUniqueSkills(chosen, seen, missing, 4);
  appendUniqueSkills(chosen, seen, FALLBACK_SKILLS, 4);
  const bridge = baseCv.skills[0] ?? app.restitchedPacket.reorderedSkills[0] ?? 'verified production systems';

  return chosen.slice(0, 4).map((skill) => {
    const gapWarning = required.some((r) => r.trim().toLowerCase() === skill.toLowerCase()) && !owned.has(skill.toLowerCase());
    return {
      focusSkill: skill,
      gapWarning,
      question: gapWarning
        ? `Gap bridge (${skill}): ${app.company} lists ${skill} for ${app.roleTitle}, which is not in your Base CV skills. How will you ramp cleanly using your verified ${bridge} experience?`
        : `Deep dive on ${skill}: Walk through a production trade-off, failure mode, or architecture decision you made with ${skill} relevant to ${app.company}.`,
    };
  });
}

function buildQuestionsToAsk(app: AppliedApplication): string[] {
  return [
    `In the first 90 days as ${app.roleTitle} at ${app.company}, what delivery milestone or bottleneck defines a clear win?`,
    `How does the ${app.company} team balance shipping velocity with reliability, testing, and on-call ownership across ${app.location}?`,
    `Which architectural trade-offs or scaling priorities are top of mind right now for the ${app.loopName} scope at ${app.company}?`,
  ];
}

export function buildInterviewPrepDossier(
  baseCv: BaseCvProfile,
  application: AppliedApplication,
  job?: PortalJob | null,
): InterviewPrepDossier {
  return {
    applicationId: application.id,
    company: application.company,
    roleTitle: application.roleTitle,
    behavioralCards: buildBehavioralCards(baseCv, application, job),
    domainQuestions: buildDomainQuestions(baseCv, application, job),
    questionsToAsk: buildQuestionsToAsk(application),
  };
}
