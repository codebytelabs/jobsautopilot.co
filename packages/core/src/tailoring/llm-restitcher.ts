import type { BaseCvProfile, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket } from '../types/autopilot';
import type { CvProfileV2 } from '../types/cv-canonical';
import type { PageDensity } from './cv-document';
import { verifyBulletFactsV2 } from './fact-verifier';
import { overlayToRestitchedPacket, restitchCvForJob, restitchCvForJobV2, type TailoredCvOverlay } from './restitcher';

export type TailorMode = 'llm_verified' | 'deterministic_verified';
export type PolishProviderUsed = 'openrouter_primary' | 'openrouter_fallback' | 'custom_batch' | 'deterministic';

export interface LlmTailorInput { readonly baseCv: BaseCvProfile; readonly loop: ProfileLoop; readonly job: PortalJob }
export type LlmRewriteFn = (args: { bullet: string; roleTitle: string; company: string; requiredSkills: readonly string[]; jobTitle: string }) => Promise<string>;
export interface LlmTailorOutput { readonly mode: TailorMode; readonly packet: RestitchedCvPacket; readonly revertedCount: number; readonly matchedKeywords: readonly string[] }

export interface PolishBatchItem { readonly highlightId: string; readonly experienceLabel: string; readonly originalBullet: string }
export interface PolishBatchItemResult { readonly highlightId: string; readonly polishedText: string }
export type BatchedPolishFn = (args: {
  readonly job: PortalJob;
  readonly candidateHeadline: string;
  readonly candidateSkills: readonly string[];
  readonly bullets: readonly PolishBatchItem[];
}) => Promise<readonly PolishBatchItemResult[]>;

export interface LlmTailorV2Input { readonly baseCvV2: CvProfileV2; readonly job: PortalJob; readonly loop?: ProfileLoop | undefined; readonly pageDensity?: PageDensity | undefined }
export interface LlmTailorV2Options { readonly maxPolishBullets?: number | undefined; readonly batchPolishFn?: BatchedPolishFn | undefined; readonly bypassCache?: boolean | undefined }
export interface LlmTailorV2Output {
  readonly mode: TailorMode;
  readonly overlay: TailoredCvOverlay;
  readonly packet: RestitchedCvPacket;
  readonly revertedCount: number;
  readonly polishedCount: number;
  readonly cacheHit: boolean;
  readonly cacheKey: string;
  readonly providerUsed: PolishProviderUsed;
  readonly matchedKeywords: readonly string[];
}

const LLM_TIMEOUT_MS = 8000;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_PRIMARY_MODEL = 'deepseek/deepseek-v4.1-flash-1017';
export const OPENROUTER_FALLBACK_MODEL = 'minimax/minimax-m3.1-flash';
const DEFAULT_POLISH_TOP_N = 12;
const MAX_POLISH_TOP_N = 20;
const MAX_CACHE_ENTRIES = 256;

interface CachedPolishEntry { readonly providerUsed: PolishProviderUsed; readonly polishes: Readonly<Record<string, string>>; readonly polishedCount: number; readonly revertedCount: number }
const polishCache = new Map<string, CachedPolishEntry>();

export function clearBulletPolishCache(): void {
  polishCache.clear();
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(n: number, bits: number): number { return (n >>> bits) | (n << (32 - bits)); }

/** Browser-safe FIPS 180-4 SHA-256 hex digest (zero Node built-in dependencies). */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Int32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getInt32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i]! + w[i]!) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    const vals = [a, b, c, d, e, f, g, hh];
    for (let i = 0; i < 8; i += 1) h[i] = (h[i]! + vals[i]!) | 0;
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

export function verifyRestitchedBullet(originalBullet: string, candidateBullet: string, baseCv: BaseCvProfile): { ok: boolean; failures: string[] } {
  const result = verifyBulletFactsV2(originalBullet, candidateBullet, baseCv.skills, '');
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
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: controller.signal });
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
      const data = (await postJson('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${apiKey}` }, { model, temperature: 0.2, messages: [{ role: 'user', content: prompt }] })) as { choices?: Array<{ message?: { content?: string } }> };
      return data.choices?.[0]?.message?.content?.trim() ?? args.bullet;
    }
    if (kind === 'anthropic') {
      const model = readEnv('ANTHROPIC_MODEL') ?? 'claude-3-5-haiku-latest';
      const data = (await postJson('https://api.anthropic.com/v1/messages', { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }, { model, max_tokens: 180, messages: [{ role: 'user', content: prompt }] })) as { content?: Array<{ text?: string }> };
      return data.content?.[0]?.text?.trim() ?? args.bullet;
    }
    const model = readEnv('GEMINI_MODEL') ?? 'gemini-2.0-flash';
    const data = (await postJson(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {}, { contents: [{ parts: [{ text: prompt }] }] })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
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
  for (const skill of job.requiredSkills) if (skill.trim() && text.includes(skill.trim().toLowerCase())) score += 1.5;
  for (const word of job.title.toLowerCase().split(/\s+/)) if (word.length >= 3 && text.includes(word)) score += 0.5;
  return score;
}

function prioritizeDiffs(diffs: readonly RestitchedBulletDiff[], job: PortalJob): RestitchedBulletDiff[] {
  return [...diffs].sort((a, b) => scoreDiffTerminology(b, job) - scoreDiffTerminology(a, job)).map((d) => ({ ...d }));
}

function collectMatchedKeywords(baseSkills: readonly string[], job: PortalJob, diffs: readonly RestitchedBulletDiff[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const baseSkillSet = new Set(baseSkills.map((s) => s.trim().toLowerCase()));
  const pushUnique = (raw: string): void => {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) { seen.add(key); out.push(clean); }
  };
  for (const skill of job.requiredSkills) if (baseSkillSet.has(skill.trim().toLowerCase())) pushUnique(skill);
  for (const diff of diffs) diff.matchedKeywords.forEach(pushUnique);
  return out;
}

async function rewriteDiffWithFactLock(diff: RestitchedBulletDiff, input: LlmTailorInput, provider: LlmRewriteFn): Promise<{ diff: RestitchedBulletDiff; reverted: boolean }> {
  const [rawRole, rawCompany] = diff.experienceLabel.split(' · ');
  try {
    const rawCandidate = await provider({ bullet: diff.originalBullet, roleTitle: rawRole?.trim() || input.job.title, company: rawCompany?.trim() || input.job.company, requiredSkills: input.job.requiredSkills, jobTitle: input.job.title });
    const candidate = rawCandidate.replace(/^[\s•\-*"']+|["']+$/g, '').trim();
    const verdict = verifyRestitchedBullet(diff.originalBullet, candidate, input.baseCv);
    if (!verdict.ok || candidate.length === 0) return { diff, reverted: true };
    return { diff: { ...diff, restitchedBullet: candidate }, reverted: false };
  } catch {
    return { diff, reverted: true };
  }
}

export async function rewriteBulletsWithFactLock(input: LlmTailorInput, provider?: LlmRewriteFn): Promise<LlmTailorOutput> {
  const baseline = restitchCvForJob(input.baseCv, input.loop, input.job);
  const activeProvider = resolveActiveProvider(provider);
  if (!activeProvider) {
    const bulletDiffs = prioritizeDiffs(baseline.bulletDiffs, input.job);
    return { mode: 'deterministic_verified', packet: { ...baseline, bulletDiffs }, revertedCount: 0, matchedKeywords: collectMatchedKeywords(input.baseCv.skills, input.job, bulletDiffs) };
  }
  const results = await Promise.all(baseline.bulletDiffs.map((d) => rewriteDiffWithFactLock(d, input, activeProvider)));
  const revertedCount = results.filter((r) => r.reverted).length;
  const bulletDiffs = prioritizeDiffs(results.map((r) => r.diff), input.job);
  return { mode: 'llm_verified', packet: { ...baseline, bulletDiffs }, revertedCount, matchedKeywords: collectMatchedKeywords(input.baseCv.skills, input.job, bulletDiffs) };
}

function buildOpenRouterBatchPrompt(args: Parameters<BatchedPolishFn>[0]): { system: string; user: string } {
  const system = [
    'You are JobsAutopilot Truth-Locked Batched CV Bullet Polisher.',
    'Preserve domain, metrics, numbers, units, timelines, and verb scope verbatim. Never invent tools or emit superlatives or [...].',
    'Return ONLY valid JSON: {"bullets":[{"highlightId":"...","polishedText":"..."}]}',
  ].join(' ');
  const user = [
    `TARGET_JOB:\n${JSON.stringify({ title: args.job.title, company: args.job.company, requiredSkills: args.job.requiredSkills, descriptionSummary: args.job.descriptionSummary })}`,
    `CANDIDATE_CONTEXT:\n${JSON.stringify({ headline: args.candidateHeadline, skills: args.candidateSkills.slice(0, 24) })}`,
    `BULLETS_BATCH:\n${JSON.stringify(args.bullets)}`,
  ].join('\n\n');
  return { system, user };
}

function parseOpenRouterBatchJson(rawText: string): PolishBatchItemResult[] {
  const stripped = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const parsed = JSON.parse(stripped) as { bullets?: Array<{ highlightId?: unknown; polishedText?: unknown }> };
  if (!Array.isArray(parsed.bullets)) throw new Error('INVALID_BATCH_SCHEMA');
  return parsed.bullets
    .filter((b): b is { highlightId: string; polishedText: string } => typeof b.highlightId === 'string' && typeof b.polishedText === 'string')
    .map((b) => ({ highlightId: b.highlightId, polishedText: b.polishedText }));
}

async function callOpenRouterBatch(apiKey: string, model: string, args: Parameters<BatchedPolishFn>[0]): Promise<PolishBatchItemResult[]> {
  const { system, user } = buildOpenRouterBatchPrompt(args);
  const data = (await postJson(OPENROUTER_URL, { Authorization: `Bearer ${apiKey}`, 'HTTP-Referer': 'https://jobsautopilot.co', 'X-Title': 'JobsAutopilot CV Bullet Polisher' }, {
    model, temperature: 0.15, max_tokens: 2400, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
  })) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('EMPTY_OPENROUTER_RESPONSE');
  return parseOpenRouterBatchJson(content);
}

async function runBatchedProvider(args: Parameters<BatchedPolishFn>[0], customFn?: BatchedPolishFn): Promise<{ providerUsed: PolishProviderUsed; results: readonly PolishBatchItemResult[] } | null> {
  if (customFn) {
    try { return { providerUsed: 'custom_batch', results: await customFn(args) }; } catch { return null; }
  }
  const apiKey = readEnv('OPENROUTER_API_KEY');
  if (!apiKey) return null;
  const primary = readEnv('OPENROUTER_PRIMARY_MODEL') ?? OPENROUTER_PRIMARY_MODEL;
  const fallback = readEnv('OPENROUTER_FALLBACK_MODEL') ?? OPENROUTER_FALLBACK_MODEL;
  try {
    return { providerUsed: 'openrouter_primary', results: await callOpenRouterBatch(apiKey, primary, args) };
  } catch {
    try {
      return { providerUsed: 'openrouter_fallback', results: await callOpenRouterBatch(apiKey, fallback, args) };
    } catch {
      return null;
    }
  }
}

function applyPolishesToOverlay(overlay: TailoredCvOverlay, polishes: Readonly<Record<string, string>>): TailoredCvOverlay {
  const bulletPolishes = { ...overlay.bulletPolishes };
  const experiences = overlay.experiences.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map((b) => {
      const next = polishes[b.highlightId];
      if (!next) return b;
      bulletPolishes[b.highlightId] = { highlightId: b.highlightId, highlightedOriginal: b.highlightedOriginal, polishedText: next };
      return { ...b, polishedText: next };
    }),
  }));
  return { ...overlay, experiences, bulletPolishes };
}

function verifyBatchPolishes(
  overlay: TailoredCvOverlay,
  baseCvV2: CvProfileV2,
  batchItems: readonly PolishBatchItemResult[],
  sentIds: ReadonlySet<string>,
): { verified: Record<string, string>; revertedCount: number; polishedCount: number } {
  const expRawById = new Map(baseCvV2.experiences.map((e) => [e.id, [e.roleTitle, e.company, e.companySummary, ...e.highlights.map((h) => h.text)].join(' ')]));
  const origById = new Map(overlay.experiences.flatMap((e) => e.bullets.map((b) => [b.highlightId, b] as const)));
  const verified: Record<string, string> = {};
  let revertedCount = 0;
  let polishedCount = 0;
  for (const item of batchItems) {
    if (!sentIds.has(item.highlightId)) continue;
    const orig = origById.get(item.highlightId);
    if (!orig) continue;
    const clean = item.polishedText.replace(/^[\s•\-*"']+|["']+$/g, '').trim();
    const ok = clean.length > 0 && verifyBulletFactsV2(orig.highlightedOriginal, clean, overlay.reorderedSkills, expRawById.get(orig.experienceId) ?? '').passed;
    if (!ok) { revertedCount += 1; continue; }
    verified[item.highlightId] = clean;
    if (clean !== orig.highlightedOriginal) polishedCount += 1;
  }
  return { verified, revertedCount, polishedCount };
}

/** Non-destructive V2 CV tailoring with ONE batched OpenRouter call per job + SHA-256 memory cache + graceful deterministic fallback. */
export async function polishOverlayWithFactLock(input: LlmTailorV2Input, options: LlmTailorV2Options = {}): Promise<LlmTailorV2Output> {
  const baseCvHash = sha256Hex(JSON.stringify(input.baseCvV2));
  const overlay = restitchCvForJobV2(input.baseCvV2, input.job, { loop: input.loop, pageDensity: input.pageDensity, baseCvHash });
  const topN = Math.min(MAX_POLISH_TOP_N, Math.max(1, options.maxPolishBullets ?? DEFAULT_POLISH_TOP_N));
  const cacheKey = sha256Hex(`${input.job.id}:${baseCvHash}:${overlay.loopId}:${overlay.resolvedDensity}:${topN}`);
  const packet = overlayToRestitchedPacket(overlay);
  const matchedKeywords = collectMatchedKeywords(overlay.reorderedSkills, input.job, packet.bulletDiffs);
  const cached = options.bypassCache ? undefined : polishCache.get(cacheKey);
  if (cached) {
    const hydrated = applyPolishesToOverlay(overlay, cached.polishes);
    return { mode: 'llm_verified', overlay: hydrated, packet: overlayToRestitchedPacket(hydrated), revertedCount: cached.revertedCount, polishedCount: cached.polishedCount, cacheHit: true, cacheKey, providerUsed: cached.providerUsed, matchedKeywords };
  }
  const candidates = overlay.experiences.flatMap((e) => e.bullets).sort((a, b) => ((b.visible ? 1000 : 0) + b.relevanceScore) - ((a.visible ? 1000 : 0) + a.relevanceScore)).slice(0, topN);
  if (candidates.length === 0) return { mode: 'deterministic_verified', overlay, packet, revertedCount: 0, polishedCount: 0, cacheHit: false, cacheKey, providerUsed: 'deterministic', matchedKeywords };
  const batchRes = await runBatchedProvider({ job: input.job, candidateHeadline: overlay.tailoredHeadline, candidateSkills: overlay.reorderedSkills, bullets: candidates.map((b) => ({ highlightId: b.highlightId, experienceLabel: b.experienceLabel, originalBullet: b.highlightedOriginal })) }, options.batchPolishFn);
  if (!batchRes) return { mode: 'deterministic_verified', overlay, packet, revertedCount: 0, polishedCount: 0, cacheHit: false, cacheKey, providerUsed: 'deterministic', matchedKeywords };
  const { verified, revertedCount, polishedCount } = verifyBatchPolishes(overlay, input.baseCvV2, batchRes.results, new Set(candidates.map((c) => c.highlightId)));
  if (!options.bypassCache) {
    if (polishCache.size >= MAX_CACHE_ENTRIES) { const oldest = polishCache.keys().next().value; if (oldest) polishCache.delete(oldest); }
    polishCache.set(cacheKey, { providerUsed: batchRes.providerUsed, polishes: verified, polishedCount, revertedCount });
  }
  const finalOverlay = applyPolishesToOverlay(overlay, verified);
  return { mode: 'llm_verified', overlay: finalOverlay, packet: overlayToRestitchedPacket(finalOverlay), revertedCount, polishedCount, cacheHit: false, cacheKey, providerUsed: batchRes.providerUsed, matchedKeywords };
}
