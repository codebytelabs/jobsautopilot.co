import type {
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
  RestitchedBulletDiff,
  RestitchedCvPacket,
} from '../types/autopilot';
import { verifyBulletFacts } from './fact-verifier';
import { restitchCvForJob } from './restitcher';

export type TailorMode = 'llm_verified' | 'deterministic_verified';

export interface LlmTailorInput {
  readonly baseCv: BaseCvProfile;
  readonly loop: ProfileLoop;
  readonly job: PortalJob;
}

export type LlmRewriteFn = (args: {
  bullet: string;
  roleTitle: string;
  company: string;
  requiredSkills: readonly string[];
  jobTitle: string;
}) => Promise<string>;

export interface LlmTailorOutput {
  readonly mode: TailorMode;
  readonly packet: RestitchedCvPacket;
  readonly revertedCount: number;
  readonly matchedKeywords: readonly string[];
}

const LLM_TIMEOUT_MS = 8000;

export function verifyRestitchedBullet(
  originalBullet: string,
  candidateBullet: string,
  _baseCv: BaseCvProfile,
): { ok: boolean; failures: string[] } {
  const result = verifyBulletFacts(candidateBullet, [originalBullet]);
  return { ok: result.passed, failures: result.failures };
}

function buildRewritePrompt(args: Parameters<LlmRewriteFn>[0]): string {
  const skills = args.requiredSkills.slice(0, 8).join(', ') || 'general';
  return [
    'Tighten this CV bullet for the target role without adding any new metric, number, tool, employer, date, or degree.',
    `Target: ${args.jobTitle} (${skills}). Role: ${args.roleTitle} at ${args.company}.`,
    `Original bullet: ${args.bullet}`,
    'Return one concise sentence with no quotes or markdown.',
  ].join('\n');
}

function readEnv(key: string): string | undefined {
  if (typeof process === 'undefined' || !process.env) return undefined;
  const val = process.env[key]?.trim();
  return val && val.length > 0 ? val : undefined;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`LLM_HTTP_${res.status}`);
    return (await res.json()) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

function createEnvProvider(kind: 'openai' | 'anthropic' | 'gemini', apiKey: string): LlmRewriteFn {
  return async (args) => {
    const prompt = buildRewritePrompt(args);
    if (kind === 'openai') {
      const model = readEnv('OPENAI_MODEL') ?? 'gpt-4o-mini';
      const data = (await postJson('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${apiKey}` }, {
        model, temperature: 0.2, messages: [{ role: 'user', content: prompt }],
      })) as { choices?: Array<{ message?: { content?: string } }> };
      return data.choices?.[0]?.message?.content?.trim() ?? args.bullet;
    }
    if (kind === 'anthropic') {
      const model = readEnv('ANTHROPIC_MODEL') ?? 'claude-3-5-haiku-latest';
      const data = (await postJson('https://api.anthropic.com/v1/messages', {
        'x-api-key': apiKey, 'anthropic-version': '2023-06-01',
      }, { model, max_tokens: 180, messages: [{ role: 'user', content: prompt }] })) as { content?: Array<{ text?: string }> };
      return data.content?.[0]?.text?.trim() ?? args.bullet;
    }
    const model = readEnv('GEMINI_MODEL') ?? 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const data = (await postJson(url, {}, { contents: [{ parts: [{ text: prompt }] }] })) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? args.bullet;
  };
}

function resolveActiveProvider(provider?: LlmRewriteFn): LlmRewriteFn | null {
  if (provider) return provider;
  const openAi = readEnv('OPENAI_API_KEY');
  if (openAi) return createEnvProvider('openai', openAi);
  const anthropic = readEnv('ANTHROPIC_API_KEY');
  if (anthropic) return createEnvProvider('anthropic', anthropic);
  const gemini = readEnv('GEMINI_API_KEY');
  return gemini ? createEnvProvider('gemini', gemini) : null;
}

function scoreDiffTerminology(diff: RestitchedBulletDiff, job: PortalJob): number {
  const text = diff.restitchedBullet.toLowerCase();
  let score = diff.matchedKeywords.length * 2;
  for (const skill of job.requiredSkills) {
    if (skill.trim() && text.includes(skill.trim().toLowerCase())) score += 1.5;
  }
  for (const word of job.title.toLowerCase().split(/\s+/)) {
    if (word.length >= 3 && text.includes(word)) score += 0.5;
  }
  return score;
}

function prioritizeDiffs(diffs: readonly RestitchedBulletDiff[], job: PortalJob): RestitchedBulletDiff[] {
  return [...diffs].sort((a, b) => scoreDiffTerminology(b, job) - scoreDiffTerminology(a, job)).map((d) => ({ ...d }));
}

function collectMatchedKeywords(baseCv: BaseCvProfile, job: PortalJob, diffs: readonly RestitchedBulletDiff[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const baseSkillSet = new Set(baseCv.skills.map((s) => s.trim().toLowerCase()));
  const pushUnique = (raw: string): void => {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  };
  for (const skill of job.requiredSkills) {
    if (baseSkillSet.has(skill.trim().toLowerCase())) pushUnique(skill);
  }
  for (const diff of diffs) diff.matchedKeywords.forEach(pushUnique);
  return out;
}

async function rewriteDiffWithFactLock(
  diff: RestitchedBulletDiff,
  input: LlmTailorInput,
  provider: LlmRewriteFn,
): Promise<{ diff: RestitchedBulletDiff; reverted: boolean }> {
  const [rawRole, rawCompany] = diff.experienceLabel.split(' · ');
  try {
    const rawCandidate = await provider({
      bullet: diff.originalBullet,
      roleTitle: rawRole?.trim() || input.job.title,
      company: rawCompany?.trim() || input.job.company,
      requiredSkills: input.job.requiredSkills,
      jobTitle: input.job.title,
    });
    const candidate = rawCandidate.replace(/^[\s•\-*"']+|["']+$/g, '').trim();
    const verdict = verifyRestitchedBullet(diff.originalBullet, candidate, input.baseCv);
    if (!verdict.ok || candidate.length === 0) return { diff, reverted: true };
    return { diff: { ...diff, restitchedBullet: candidate }, reverted: false };
  } catch {
    return { diff, reverted: true };
  }
}

export async function rewriteBulletsWithFactLock(
  input: LlmTailorInput,
  provider?: LlmRewriteFn,
): Promise<LlmTailorOutput> {
  const baseline = restitchCvForJob(input.baseCv, input.loop, input.job);
  const activeProvider = resolveActiveProvider(provider);
  if (!activeProvider) {
    const bulletDiffs = prioritizeDiffs(baseline.bulletDiffs, input.job);
    const matchedKeywords = collectMatchedKeywords(input.baseCv, input.job, bulletDiffs);
    return { mode: 'deterministic_verified', packet: { ...baseline, bulletDiffs }, revertedCount: 0, matchedKeywords };
  }
  const results = await Promise.all(baseline.bulletDiffs.map((d) => rewriteDiffWithFactLock(d, input, activeProvider)));
  const revertedCount = results.filter((r) => r.reverted).length;
  const bulletDiffs = prioritizeDiffs(results.map((r) => r.diff), input.job);
  const matchedKeywords = collectMatchedKeywords(input.baseCv, input.job, bulletDiffs);
  return { mode: 'llm_verified', packet: { ...baseline, bulletDiffs }, revertedCount, matchedKeywords };
}
