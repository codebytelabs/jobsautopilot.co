import type {
  BaseCvExperience,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
  RestitchedBulletDiff,
  RestitchedCvPacket,
  ScreeningQaItem,
} from '../types/autopilot';

interface RankedBullet {
  exp: BaseCvExperience;
  bullet: string;
  bulletIndex: number;
  score: number;
}

const AI_VERBS = ['Orchestrated', 'Engineered', 'Operationalized', 'Deployed'] as const;
const PRODUCT_VERBS = ['Shipped', 'Delivered', 'Spearheaded', 'Built'] as const;
const SYSTEMS_VERBS = ['Architected', 'Scaled', 'Hardened', 'Engineered'] as const;

function toLowerSet(items: readonly string[]): Set<string> {
  return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

function uniqueBaseSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of skills) {
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (key.length === 0 || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function classifyVerifiedSkills(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob): {
  triple: string[];
  jobVerified: string[];
  loopVerified: string[];
  reorderedSkills: string[];
} {
  const baseSkills = uniqueBaseSkills(baseCv.skills);
  const loopSet = toLowerSet(loop.highlightedSkills);
  const jobSet = toLowerSet(job.requiredSkills);
  const triple = baseSkills.filter((s) => loopSet.has(s.toLowerCase()) && jobSet.has(s.toLowerCase()));
  const jobVerified = baseSkills.filter((s) => jobSet.has(s.toLowerCase()));
  const loopVerified = baseSkills.filter((s) => loopSet.has(s.toLowerCase()));
  const reorderedSkills = uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified, ...baseSkills]);
  return { triple, jobVerified, loopVerified, reorderedSkills };
}

function buildHeadline(baseCv: BaseCvProfile, loop: ProfileLoop, topSkills: readonly string[]): string {
  const focus = topSkills.slice(0, 2);
  return focus.length > 0
    ? `${loop.name} (${focus.join(' · ')}) — ${baseCv.headline}`
    : `${loop.name} — ${baseCv.headline}`;
}

function buildSummary(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, verifiedFocus: readonly string[]): string {
  const skillsNote = verifiedFocus.length > 0 ? ` Verified strengths: ${verifiedFocus.slice(0, 4).join(', ')}.` : '';
  return `${baseCv.summary} Tailored for ${job.company} (${loop.name}): ${loop.accentAngle}.${skillsNote}`;
}

function scoreBulletOverlap(bullet: string, roleTitle: string, loop: ProfileLoop, targetTokens: readonly string[]): number {
  const lower = bullet.toLowerCase();
  let score = targetTokens.reduce((acc, token) => (token && lower.includes(token) ? acc + 1 : acc), 0);
  const roleLower = roleTitle.toLowerCase();
  const loopTokens = toLowerSet([...loop.name.split(/\s+/), ...loop.roleTitles.flatMap((t) => t.split(/\s+/))]);
  for (const lt of loopTokens) {
    if (lt.length >= 3 && roleLower.includes(lt)) score += 0.35;
  }
  return /\d/.test(bullet) ? score + 0.25 : score;
}

function selectLeadVerb(originalFirstWord: string, loopName: string): string {
  const pool = /ai|ml|llm|rag|platform|data|agent/i.test(loopName)
    ? AI_VERBS
    : /founding|full|product|frontend|growth/i.test(loopName)
      ? PRODUCT_VERBS
      : SYSTEMS_VERBS;
  const origLower = originalFirstWord.toLowerCase();
  return pool.find((verb) => verb.toLowerCase() !== origLower) ?? pool[0];
}

function rewriteBulletForLoop(bullet: string, loop: ProfileLoop, job: PortalJob, verifiedInBullet: readonly string[]): string {
  const match = /^([A-Za-z]+)(\s+[\s\S]*)$/.exec(bullet);
  const focus = verifiedInBullet.slice(0, 2).join(' & ');
  const tag = focus.length > 0 ? ` [${loop.name}: ${focus}]` : ` [${loop.name} · ${job.company}]`;
  if (match) {
    const [, firstWord = '', rest = ''] = match;
    return `${selectLeadVerb(firstWord, loop.name)}${rest}${tag}`;
  }
  return `${selectLeadVerb('', loop.name)} — ${bullet}${tag}`;
}

function rankAndRestitchBullets(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  verifiedPool: readonly string[],
): RestitchedBulletDiff[] {
  const targetTokens = Array.from(toLowerSet([...job.requiredSkills, ...loop.highlightedSkills]));
  const ranked: RankedBullet[] = baseCv.experiences.flatMap((exp) =>
    exp.bullets.map((bullet, bulletIndex) => ({
      exp,
      bullet,
      bulletIndex,
      score: scoreBulletOverlap(bullet, exp.roleTitle, loop, targetTokens),
    })),
  );
  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, 3).map(({ exp, bullet, bulletIndex }) => {
    const lower = bullet.toLowerCase();
    const matchedKeywords = verifiedPool.filter((skill) => lower.includes(skill.toLowerCase()));
    return {
      id: `${exp.id}-b${bulletIndex}`,
      experienceLabel: `${exp.roleTitle} · ${exp.company}`,
      originalBullet: bullet,
      restitchedBullet: rewriteBulletForLoop(bullet, loop, job, matchedKeywords),
      matchedKeywords,
      groundedFactLabel: `Grounded in Base CV · ${exp.company}`,
    };
  });
}

function buildScreeningQa(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  verifiedFocus: readonly string[],
  topDiff: RestitchedBulletDiff | undefined,
): ScreeningQaItem[] {
  const skillsText = verifiedFocus.slice(0, 3).join(', ') || baseCv.headline;
  const anchorText = topDiff ? ` (${topDiff.groundedFactLabel})` : '';
  const salaryAnswer = loop.minSalaryUsd > 0
    ? `Targeting ${loop.currency} ${loop.minSalaryUsd.toLocaleString('en-US')}+ base aligned with the ${job.salaryLabel} range.`
    : `Open to competitive compensation aligned with the ${job.salaryLabel} range.`;
  const visaAnswer = loop.visaSponsorshipNeeded
    ? `Yes — requesting employer visa sponsorship for ${job.location}${job.visaFriendly ? ' (visa-friendly role)' : ''}.`
    : `No — authorized to work without employer sponsorship across ${loop.targetCountries.join(', ')}.`;
  return [
    {
      id: 'qa-role-fit',
      question: `Why are you a strong fit for ${job.title} at ${job.company}?`,
      answer: `${baseCv.headline} focused on ${loop.accentAngle} with verified ${skillsText} experience${anchorText}.`,
      needsHumanInput: false,
    },
    { id: 'qa-salary', question: `What are your compensation expectations (${loop.currency})?`, answer: salaryAnswer, needsHumanInput: false },
    {
      id: 'qa-visa',
      question: `Will you require visa sponsorship for ${job.location}?`,
      answer: visaAnswer,
      needsHumanInput: loop.visaSponsorshipNeeded && !job.visaFriendly,
    },
  ];
}

function computeAtsScore(baseCv: BaseCvProfile, job: PortalJob, tripleCount: number, jobVerifiedCount: number): number {
  if (job.requiredSkills.length === 0) {
    return Math.min(100, 82 + Math.min(18, baseCv.experiences.length * 4));
  }
  const raw = Math.round(45 + (jobVerifiedCount / job.requiredSkills.length) * 40 + Math.min(15, tripleCount * 5));
  return Math.max(0, Math.min(100, raw));
}

export function restitchCvForJob(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob): RestitchedCvPacket {
  const { triple, jobVerified, loopVerified, reorderedSkills } = classifyVerifiedSkills(baseCv, loop, job);
  const headlineSkills = triple.length > 0 ? triple : jobVerified.length > 0 ? jobVerified : loopVerified;
  const verifiedPool = uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified]);
  const bulletDiffs = rankAndRestitchBullets(baseCv, loop, job, verifiedPool);
  return {
    tailoredHeadline: buildHeadline(baseCv, loop, headlineSkills),
    tailoredSummary: buildSummary(baseCv, loop, job, headlineSkills),
    reorderedSkills,
    bulletDiffs,
    screeningQa: buildScreeningQa(baseCv, loop, job, headlineSkills, bulletDiffs[0]),
    atsCompatibilityScore: computeAtsScore(baseCv, job, triple.length, jobVerified.length),
  };
}
