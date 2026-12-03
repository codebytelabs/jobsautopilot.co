import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export class PromptLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PromptLoadError';
  }
}

export const PROMPT_IDS = [
  'jd-extract',
  'onboarding-interview',
  'resume-drafter',
  'fact-check-reviewer',
  'gap-questions',
  'ats-custom-qa',
  'ghost-specificity',
  'interview-dossier',
] as const;

export type PromptId = (typeof PROMPT_IDS)[number];
export type TaskTier = 'budget' | 'frontier' | 'verifier';

export interface PromptDocument {
  readonly id: PromptId;
  readonly version: string;
  readonly task_tier: TaskTier;
  readonly temperature: number;
  readonly max_output_tokens: number;
  readonly prompt_cache: boolean;
  readonly tools_enabled: boolean;
  readonly body: string;
}

const PROMPT_DIR = fileURLToPath(new URL('../prompts/v1/', import.meta.url));
const cache = new Map<string, PromptDocument>();
const REQUIRED = [
  'id',
  'version',
  'task_tier',
  'temperature',
  'max_output_tokens',
  'prompt_cache',
  'tools_enabled',
] as const;

export function loadPrompt(id: PromptId): PromptDocument {
  const hit = cache.get(id);
  if (hit) return hit;
  const raw = readFileSync(join(PROMPT_DIR, `${id}.v1.md`), 'utf8');
  const doc = parsePrompt(id, raw);
  cache.set(id, doc);
  return doc;
}

export function loadAllPrompts(): readonly PromptDocument[] {
  return PROMPT_IDS.map((id) => loadPrompt(id));
}

function parsePrompt(expectedId: PromptId, raw: string): PromptDocument {
  const split = splitFrontmatter(raw);
  const meta = parseMeta(split.meta);
  requireKeys(meta);
  return {
    id: requireId(meta.id, expectedId),
    version: requireText(meta.version, 'version'),
    task_tier: requireTier(meta.task_tier),
    temperature: requireNumber(meta.temperature, 'temperature'),
    max_output_tokens: requireInt(meta.max_output_tokens),
    prompt_cache: requireBool(meta.prompt_cache, 'prompt_cache'),
    tools_enabled: requireBool(meta.tools_enabled, 'tools_enabled'),
    body: split.body,
  };
}

function splitFrontmatter(raw: string): { meta: string; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  const meta = match?.[1];
  if (match === null || meta === undefined) throw new PromptLoadError('missing frontmatter');
  return { meta, body: raw.slice(match[0].length) };
}

function parseMeta(meta: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of meta.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    const sep = trimmed.indexOf(':');
    if (sep <= 0) throw new PromptLoadError('bad frontmatter line');
    out[trimmed.slice(0, sep).trim()] = trimmed.slice(sep + 1).trim();
  }
  return out;
}

function requireKeys(meta: Record<string, string>): void {
  for (const key of REQUIRED) {
    if (meta[key] === undefined || meta[key] === '') {
      throw new PromptLoadError(`missing frontmatter ${key}`);
    }
  }
}

function requireId(value: string | undefined, expected: PromptId): PromptId {
  if (value !== expected) throw new PromptLoadError(`prompt id ${value ?? ''}`);
  return expected;
}

function requireText(value: string | undefined, key: string): string {
  if (value === undefined || value.length === 0) throw new PromptLoadError(`missing ${key}`);
  return value;
}

function requireTier(value: string | undefined): TaskTier {
  if (value === 'budget' || value === 'frontier' || value === 'verifier') return value;
  throw new PromptLoadError(`invalid task_tier ${value ?? ''}`);
}

function requireNumber(value: string | undefined, key: string): number {
  if (value === undefined) throw new PromptLoadError(`missing ${key}`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new PromptLoadError(`invalid ${key}`);
  return parsed;
}

function requireInt(value: string | undefined): number {
  const parsed = requireNumber(value, 'max_output_tokens');
  if (!Number.isInteger(parsed)) throw new PromptLoadError('invalid max_output_tokens');
  return parsed;
}

function requireBool(value: string | undefined, key: string): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new PromptLoadError(`invalid ${key}`);
}
