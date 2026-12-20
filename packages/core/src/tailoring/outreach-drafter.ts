import type {
  BaseCvProfile,
  CoverNoteDraft,
  PortalJob,
  ProfileLoop,
  RestitchedCvPacket,
} from '../types/autopilot';
import { verifyAccentAngle } from './restitcher';

const SKILL_ALIASES: Readonly<Record<string, readonly string[]>> = {
  postgresql: ['postgres', 'psql'],
  postgres: ['postgresql'],
  kubernetes: ['k8s'],
  k8s: ['kubernetes'],
  typescript: ['ts'],
  javascript: ['js'],
  golang: ['go'],
  go: ['golang'],
  'next.js': ['nextjs'],
  nextjs: ['next.js'],
  'node.js': ['nodejs', 'node'],
};

const SKILL_ADJACENCY: Readonly<Record<string, readonly string[]>> = {
  kubernetes: ['docker', 'terraform', 'aws', 'gcp', 'azure', 'linux'],
  k8s: ['docker', 'terraform', 'aws', 'gcp', 'azure'],
  docker: ['kubernetes', 'k8s', 'linux', 'terraform'],
  terraform: ['kubernetes', 'docker', 'aws', 'gcp', 'azure'],
  aws: ['gcp', 'azure', 'kubernetes', 'terraform', 'docker'],
  gcp: ['aws', 'azure', 'kubernetes', 'terraform'],
  azure: ['aws', 'gcp', 'kubernetes', 'terraform'],
  kafka: ['rabbitmq', 'redis', 'postgresql', 'go', 'sql'],
  postgresql: ['sql', 'mysql', 'sqlite', 'redis'],
  postgres: ['sql', 'mysql', 'sqlite', 'redis'],
  mysql: ['postgresql', 'postgres', 'sql'],
  graphql: ['typescript', 'react', 'rest', 'grpc', 'node.js'],
  grpc: ['go', 'golang', 'graphql', 'kafka'],
  'next.js': ['react', 'typescript', 'tailwind'],
  react: ['next.js', 'typescript', 'tailwind', 'css'],
  typescript: ['javascript', 'react', 'node.js', 'go'],
  python: ['go', 'typescript', 'sql', 'rag', 'evals'],
  go: ['rust', 'java', 'python', 'typescript', 'kafka'],
  rust: ['go', 'c++', 'c'],
  rag: ['python', 'evals', 'llm', 'pgvector', 'postgresql'],
  evals: ['rag', 'python', 'llm', 'typescript'],
  spark: ['kafka', 'python', 'sql', 'dbt', 'airflow'],
  dbt: ['sql', 'postgresql', 'spark', 'python'],
  redis: ['postgresql', 'kafka', 'go'],
  elixir: ['go', 'kafka', 'postgresql'],
};

function findOwnedSkill(ownedSkills: readonly string[], candidateLower: string): string | null {
  const direct = ownedSkills.find((s) => s.trim().toLowerCase() === candidateLower);
  if (direct) return direct.trim();
  const aliases = SKILL_ALIASES[candidateLower] ?? [];
  for (const alias of aliases) {
    const found = ownedSkills.find((s) => s.trim().toLowerCase() === alias);
    if (found) return found.trim();
  }
  return null;
}

export function detectSkillBridges(
  baseCv: BaseCvProfile,
  job: PortalJob,
): { matched: string[]; missing: Array<{ skill: string; relatedOwnedSkill: string | null }> } {
  const seen = new Set<string>();
  const matched: string[] = [];
  const missing: Array<{ skill: string; relatedOwnedSkill: string | null }> = [];
  for (const raw of job.requiredSkills) {
    const skill = raw.trim();
    const key = skill.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (findOwnedSkill(baseCv.skills, key)) {
      matched.push(skill);
      continue;
    }
    const relatedList = SKILL_ADJACENCY[key] ?? [];
    let relatedOwnedSkill: string | null = null;
    for (const rel of relatedList) {
      const owned = findOwnedSkill(baseCv.skills, rel);
      if (owned) {
        relatedOwnedSkill = owned;
        break;
      }
    }
    missing.push({ skill, relatedOwnedSkill });
  }
  return { matched, missing };
}

function clampToMaxWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  const sliced = words.slice(0, maxWords).join(' ').replace(/[,;:\-–]+$/, '');
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

function formatVerifiedSkills(baseCv: BaseCvProfile, job: PortalJob, packet: RestitchedCvPacket): string[] {
  const { matched } = detectSkillBridges(baseCv, job);
  return matched.length > 0 ? matched.slice(0, 4) : packet.reorderedSkills.slice(0, 4);
}

function formatBulletEvidence(packet: RestitchedCvPacket, fallbackSummary: string): string {
  const bullets = packet.bulletDiffs.slice(0, 2);
  if (bullets.length === 0) return fallbackSummary;
  return bullets
    .map((b) => {
      const org = b.experienceLabel.split(' · ')[1] ?? b.experienceLabel;
      return `At ${org}, I delivered this outcome: ${b.restitchedBullet}`;
    })
    .join(' ');
}

const WORK_MODE_ONLY_RE = /^(hybrid|remote|onsite|on-site|on site|flexible|worldwide|global)$/i;

function formatWorkLocationClause(workMode: PortalJob['workMode'], jobLocation: string, candidateLocation: string): string {
  const loc = jobLocation.trim();
  const candLoc = candidateLocation.trim();
  const modeLower = workMode.toLowerCase();
  const isModeOnly = !loc || WORK_MODE_ONLY_RE.test(loc) || loc.toLowerCase() === modeLower;
  if (isModeOnly) {
    return modeLower === 'remote' && candLoc ? `remote work from ${candLoc}` : `${workMode} work`;
  }
  if (modeLower === 'remote') return `remote work aligned with ${loc}`;
  return `${workMode} work in ${loc}`;
}

function buildCoverParagraphs(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  packet: RestitchedCvPacket,
  topSkills: readonly string[],
): string {
  const skillsText = topSkills.join(', ') || baseCv.headline;
  const p1 = `Hello ${job.company} hiring team — I am applying for the ${job.title} role to contribute directly across ${skillsText}.`;
  const evidence = formatBulletEvidence(packet, baseCv.summary).trim();
  const safeAngle = verifyAccentAngle(loop.accentAngle, baseCv) ? loop.accentAngle.trim() : '';
  const dayOneFocus = safeAngle || (skillsText ? `${skillsText} delivery` : `${job.title} priorities`);
  const bridge = `That background maps directly to day-one work advancing ${dayOneFocus} for ${job.company}.`;
  const p2 = evidence ? `${evidence} ${bridge}` : bridge;
  const locationClause = formatWorkLocationClause(job.workMode, job.location, baseCv.location);
  const p3 = `I am ready to step in for ${locationClause} and share technical context on any of these deliverables.\n\n${baseCv.fullName}`;
  return [p1, p2, p3].join('\n\n');
}

function buildRecruiterNote(
  baseCv: BaseCvProfile,
  job: PortalJob,
  packet: RestitchedCvPacket,
  topSkills: readonly string[],
): string {
  const topBullet = packet.bulletDiffs[0]?.restitchedBullet ?? baseCv.summary;
  const skillsLine = topSkills.slice(0, 3).join(', ');
  const draft = `Hi ${job.company} team — ${baseCv.headline} with ${skillsLine} experience applying for ${job.title}. ${topBullet} Happy to share details if helpful. — ${baseCv.fullName}`;
  return clampToMaxWords(draft, 75);
}

export function draftCoverAndRecruiterNote(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  packet: RestitchedCvPacket,
): CoverNoteDraft {
  const topSkills = formatVerifiedSkills(baseCv, job, packet);
  const subjectSkills = topSkills.slice(0, 3).join(', ');
  const subjectLine = subjectSkills
    ? `${job.title} at ${job.company} — ${baseCv.fullName} (${subjectSkills})`
    : `${job.title} at ${job.company} — ${baseCv.fullName}`;
  const coverLetterBody = buildCoverParagraphs(baseCv, loop, job, packet, topSkills);
  const recruiterColdNote = buildRecruiterNote(baseCv, job, packet, topSkills);
  const groundedFactsUsed = [
    ...packet.bulletDiffs.slice(0, 2).map((b) => b.restitchedBullet),
    ...topSkills.map((s) => `Verified skill: ${s}`),
  ];
  return {
    subjectLine,
    coverLetterBody,
    recruiterColdNote,
    groundedFactsUsed,
  };
}
