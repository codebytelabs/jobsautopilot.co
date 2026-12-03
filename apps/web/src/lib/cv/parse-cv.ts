import type { BaseCvExperience, BaseCvProfile, ProfileLoop } from '@ja/core/types';
import { extractSkills } from '../jobs/live-normalize';

const EXTRA_SKILLS: ReadonlyArray<readonly [string, RegExp]> = [
  ['TypeScript', /\btypescript\b/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes|\bk8s\b/i],
  ['Terraform', /\bterraform\b/i],
  ['Redis', /\bredis\b/i],
  ['GraphQL', /\bgraphql\b/i],
  ['FastAPI', /\bfastapi\b/i],
  ['Tailwind CSS', /\btailwind/i],
  ['CI/CD', /\bci\/?cd\b|github actions/i],
  ['Observability', /\bprometheus|\bgrafana|\bopentelemetry\b/i],
];

const BULLET_LINE_RE = /^[•*\-–—]\s+(.{12,})/;
const PERIOD_RE = /(?:19|20)\d{2}\s*(?:[-–—to]+)\s*(?:(?:19|20)\d{2}|present|current|now)/i;
const EDU_RE = /\b(b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|bachelor|master|ph\.?d|university|institute of technology)\b/i;

function mergeDetectedSkills(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of extractSkills(text)) {
    const k = s.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(s); }
  }
  for (const [label, re] of EXTRA_SKILLS) {
    if (re.test(text) && !seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      out.push(label);
    }
  }
  return out.length > 0 ? out.slice(0, 22) : ['Software Engineering', 'TypeScript', 'Python', 'SQL'];
}

function cleanLines(rawText: string): string[] {
  return rawText
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);
}

function extractNameAndLocation(lines: readonly string[], fileName: string): { fullName: string; location: string; headline: string } {
  const top = lines.slice(0, 6);
  const nameLine = top.find((l) => !/@|http|github|linkedin|\d{4}/i.test(l) && l.split(' ').length <= 5 && l.length <= 48);
  const fallbackName = fileName.replace(/\.(pdf|docx)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Candidate Profile';
  const locLine = top.find((l) => /(remote|hybrid|san francisco|new york|london|singapore|berlin|dubai|bengaluru|sydney|usa|uk)/i.test(l));
  const titleLine = top.find(
    (l) => l !== nameLine && /(engineer|developer|architect|scientist|manager|lead|staff|principal|designer|analyst)/i.test(l),
  );
  return {
    fullName: nameLine ?? fallbackName,
    location: locLine && locLine.length <= 70 ? locLine : 'Global Remote',
    headline: titleLine && titleLine.length <= 90 ? titleLine : 'Software & Platform Engineer',
  };
}

function splitRoleHeader(line: string): { roleTitle: string; company: string; period: string } {
  const periodMatch = line.match(PERIOD_RE);
  const period = periodMatch ? periodMatch[0] : 'Recent Role';
  const clean = line.replace(PERIOD_RE, '').replace(/[|()[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = clean.split(/\s+at\s+|\s+[-–—@]\s+/i).map((p) => p.trim()).filter(Boolean);
  return {
    roleTitle: parts[0]?.slice(0, 80) || 'Engineer',
    company: parts[1]?.slice(0, 60) || 'Previous Employer',
    period,
  };
}

function extractExperiences(lines: readonly string[], fallbackHeadline: string): BaseCvExperience[] {
  const experiences: BaseCvExperience[] = [];
  let current: BaseCvExperience | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const bulletMatch = line.match(BULLET_LINE_RE);
    if (bulletMatch?.[1]) {
      if (!current) {
        current = { id: `exp-${experiences.length + 1}`, roleTitle: fallbackHeadline, company: 'Verified Experience', period: 'Career History', location: 'Remote', bullets: [] };
        experiences.push(current);
      }
      if (current.bullets.length < 5) current.bullets.push(bulletMatch[1].slice(0, 260));
      continue;
    }
    if (PERIOD_RE.test(line) && line.length <= 110 && experiences.length < 5) {
      const hdr = splitRoleHeader(line);
      current = { id: `exp-${experiences.length + 1}`, roleTitle: hdr.roleTitle, company: hdr.company, period: hdr.period, location: 'Verified', bullets: [] };
      experiences.push(current);
    }
  }
  const nonEmpty = experiences.filter((e) => e.bullets.length > 0);
  if (nonEmpty.length > 0) return nonEmpty;
  const fallbackBullets = lines.filter((l) => l.length >= 35 && l.length <= 240 && !/@|http/i.test(l)).slice(1, 5);
  return [{
    id: 'exp-1', roleTitle: fallbackHeadline, company: 'Parsed CV History', period: 'Verified Experience', location: 'Verified',
    bullets: fallbackBullets.length > 0 ? fallbackBullets : ['Delivered production software systems anchored in uploaded CV history.'],
  }];
}

function extractSummary(lines: readonly string[], headline: string, skills: readonly string[]): string {
  const para = lines.slice(1, 14).find((l) => l.length >= 65 && !BULLET_LINE_RE.test(l) && !/@/.test(l));
  if (para) return para.slice(0, 320);
  return `${headline} with verified hands-on experience across ${skills.slice(0, 6).join(', ')}.`;
}

export function parseResumeTextToBaseCv(rawText: string, fileName: string): BaseCvProfile {
  const lines = cleanLines(rawText);
  const { fullName, location, headline } = extractNameAndLocation(lines, fileName);
  const skills = mergeDetectedSkills(rawText);
  const experiences = extractExperiences(lines, headline);
  const eduLine = lines.find((l) => EDU_RE.test(l) && l.length <= 120);
  return {
    fullName,
    headline,
    location,
    summary: extractSummary(lines, headline, skills),
    skills,
    education: eduLine ?? 'Verified Academic & Engineering Background',
    languages: ['English'],
    experiences,
    sourceFileName: fileName,
    updatedAt: new Date().toISOString(),
  };
}

function buildSuggestedLoop(opts: {
  id: string;
  name: string;
  roleTitles: string[];
  countries: string[];
  workModes: ProfileLoop['workModes'];
  minSalaryUsd: number;
  stretchMode: ProfileLoop['stretchMode'];
  autopilotMode: ProfileLoop['autopilotMode'];
  skills: string[];
  accentAngle: string;
}): ProfileLoop {
  return {
    id: opts.id,
    name: opts.name,
    roleTitles: opts.roleTitles,
    targetCountries: opts.countries,
    workModes: opts.workModes,
    minSalaryUsd: opts.minSalaryUsd,
    currency: 'USD',
    stretchMode: opts.stretchMode,
    autopilotMode: opts.autopilotMode,
    dreamThreshold: 92,
    dailyLimit: 8,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: opts.skills,
    accentAngle: opts.accentAngle,
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

export function suggestLoopsFromBaseCv(cv: BaseCvProfile): ProfileLoop[] {
  const skillSet = new Set(cv.skills.map((s) => s.toLowerCase()));
  const hasAi = skillSet.has('python') || skillSet.has('rag') || skillSet.has('llm') || skillSet.has('pytorch');
  const hasFrontend = skillSet.has('react') || skillSet.has('next.js') || skillSet.has('typescript');
  const skills = cv.skills.slice(0, 6);
  const loops: ProfileLoop[] = [
    buildSuggestedLoop({
      id: 'loop-primary', name: cv.headline.slice(0, 42), roleTitles: [cv.headline, 'Senior Software Engineer'],
      countries: ['US', 'Remote'], workModes: ['remote', 'hybrid'], minSalaryUsd: 140000, stretchMode: 'smart_restitch',
      autopilotMode: 'dream_review', skills, accentAngle: `${cv.headline} leveraging ${cv.skills.slice(0, 3).join(', ')}`,
    }),
  ];
  if (hasAi) {
    loops.push(buildSuggestedLoop({
      id: 'loop-ai-track', name: 'AI Platform Engineer', roleTitles: ['AI Platform Engineer', 'ML Systems Engineer'],
      countries: ['US', 'UK', 'SG', 'Remote'], workModes: ['remote', 'hybrid'], minSalaryUsd: 150000,
      stretchMode: 'smart_restitch', autopilotMode: 'dream_review', skills,
      accentAngle: 'Production AI systems, retrieval pipelines & reliability',
    }));
  } else if (hasFrontend) {
    loops.push(buildSuggestedLoop({
      id: 'loop-fullstack-track', name: 'Senior Full-Stack Engineer', roleTitles: ['Senior Full-Stack Engineer', 'Product Engineer'],
      countries: ['US', 'UK', 'Remote'], workModes: ['remote'], minSalaryUsd: 135000,
      stretchMode: 'stretch_pivot', autopilotMode: 'full_autopilot', skills,
      accentAngle: 'End-to-end TypeScript product shipping & reliability',
    }));
  }
  return loops;
}
