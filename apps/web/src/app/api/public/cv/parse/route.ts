import {
  callOpenRouterJsonWithFallback,
  loadPrompt,
  OPENROUTER_FALLBACK_MODEL,
  selectRoute,
  sha256Hex,
} from '@ja/ai';
import {
  cvProfileDtoToCanonicalV2,
  parseCvTier1,
  verifyExtractedCvProvenance,
  type Tier0Extraction,
} from '@ja/core/cv-extract';
import {
  createEmptyCvProfileV2,
  CvProfileV2Schema,
  projectV2ToLegacyBaseCv,
  type CvProfileV2,
} from '@ja/core/types';
import { extractResumeFromBytes } from '../../../../../lib/cv/extract-resume-text';
import { suggestLoopsFromBaseCv } from '../../../../../lib/cv/parse-cv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ParseMode = 'auto' | 'tier1' | 'deep';
interface ParsedRequestInput {
  rawText: string;
  fileName: string;
  parser: string;
  extractedPayload?: Tier0Extraction | undefined;
  mode: ParseMode;
}

const MAX_CV_BYTES = Math.floor(4.4 * 1024 * 1024);
const MAX_TEXT_CHARS = 200_000;
const MAX_PROMPT_CHARS = 40_000;
const SLIDING_WINDOW_MS = 10 * 60 * 1000;
const SLIDING_MAX_AI = 4;
const FREE_CAP_WINDOW_MS = 24 * 60 * 60 * 1000;
const FREE_DEEP_CAP = 2;
const MAX_CACHE_ENTRIES = 256;

const deepCache = new Map<string, CvProfileV2>();
const ipSlidingLog = new Map<string, number[]>();
const ipFreeDeepLog = new Map<string, number[]>();

function isUploadFile(entry: unknown): entry is File {
  return typeof entry === 'object' && entry !== null && typeof (entry as File).arrayBuffer === 'function';
}

function normalizeMode(value: unknown): ParseMode {
  return value === 'tier1' || value === 'deep' ? value : 'auto';
}

function extractClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return request.headers.get('x-real-ip')?.trim() || 'local';
}

function checkWindowQuota(store: Map<string, number[]>, ip: string, windowMs: number, limit: number): boolean {
  const now = Date.now();
  const recent = (store.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= limit) {
    store.set(ip, recent);
    return false;
  }
  return true;
}

function recordWindowHit(store: Map<string, number[]>, ip: string, windowMs: number): void {
  const now = Date.now();
  const recent = (store.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  recent.push(now);
  store.set(ip, recent);
}

function setBoundedCache(key: string, value: CvProfileV2): void {
  if (deepCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = deepCache.keys().next().value;
    if (oldest !== undefined) deepCache.delete(oldest);
  }
  deepCache.set(key, value);
}

async function parseJsonRequest(request: Request): Promise<ParsedRequestInput | Response> {
  const body = (await request.json()) as Record<string, unknown> | null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (text.length < 20 || text.length > MAX_TEXT_CHARS) {
    return Response.json({ ok: false, error: 'INVALID_TEXT', message: 'Resume text must be between 20 and 200,000 characters.' }, { status: 400 });
  }
  const fileName = typeof body?.fileName === 'string' && body.fileName.trim() ? body.fileName.trim() : 'resume.txt';
  const payload = body?.extractedPayload as Tier0Extraction | undefined;
  const extractedPayload = payload && typeof payload.plainText === 'string' && Array.isArray(payload.blocks) ? payload : undefined;
  return { rawText: text, fileName, parser: extractedPayload ? 'client_tier0' : 'plain_text', extractedPayload, mode: normalizeMode(body?.mode) };
}

async function parseMultipartRequest(request: Request): Promise<ParsedRequestInput | Response> {
  const form = await request.formData();
  const entry = form.get('file');
  if (!isUploadFile(entry)) {
    return Response.json({ ok: false, error: 'FILE_REQUIRED', message: 'Upload a PDF or DOCX resume.' }, { status: 400 });
  }
  if (entry.size === 0 || entry.size > MAX_CV_BYTES) {
    return Response.json({ ok: false, error: 'INVALID_SIZE', message: 'Resume must be non-empty and under 4.4 MB.' }, { status: 400 });
  }
  const bytes = new Uint8Array(await entry.arrayBuffer());
  const fileName = entry.name || 'resume.docx';
  const extracted = await extractResumeFromBytes(bytes, fileName);
  if (!extracted.ok) {
    return Response.json({ ok: false, error: extracted.code, message: extracted.message }, { status: extracted.status });
  }
  return { rawText: extracted.text, fileName, parser: extracted.parser, extractedPayload: extracted.extraction, mode: normalizeMode(form.get('mode')) };
}

function asRecord(val: unknown): Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
}

function coerceModelCvProfileV2(raw: unknown, tier1V2: CvProfileV2): CvProfileV2 | null {
  const obj = asRecord(raw);
  const empty = createEmptyCvProfileV2(tier1V2.extractionAudit.sourceFileName);
  const merged = {
    ...empty,
    ...obj,
    schemaVersion: '2.0' as const,
    identity: { ...empty.identity, ...asRecord(obj.identity) },
    contact: { ...empty.contact, ...asRecord(obj.contact) },
    extractionAudit: {
      ...tier1V2.extractionAudit,
      tierUsed: 'tier2' as const,
      warnings: Array.isArray(asRecord(obj.extractionAudit).warnings)
        ? (asRecord(obj.extractionAudit).warnings as unknown[]).filter((w): w is string => typeof w === 'string')
        : [...tier1V2.extractionAudit.warnings],
    },
  };
  const parsed = CvProfileV2Schema.safeParse(merged);
  return parsed.success ? parsed.data : null;
}

function buildNormalizeMessages(rawText: string, fileName: string): Array<{ role: 'system' | 'user'; content: string }> {
  const doc = loadPrompt('cv-normalize');
  const marker = '\nUSER:\n';
  const splitIdx = doc.body.indexOf(marker);
  const systemText = (splitIdx >= 0 ? doc.body.slice(0, splitIdx) : doc.body).replace(/^SYSTEM:\s*/, '').trim();
  const userTemplate = splitIdx >= 0 ? doc.body.slice(splitIdx + marker.length).trim() : '{raw_cv_text}';
  const userText = userTemplate
    .replace('{source_file_name}', fileName)
    .replace('{raw_cv_text}', rawText.slice(0, MAX_PROMPT_CHARS));
  return [{ role: 'system', content: systemText }, { role: 'user', content: userText }];
}

async function runTier2Normalization(
  rawText: string,
  fileName: string,
  tier1V2: CvProfileV2,
): Promise<CvProfileV2 | null> {
  const route = selectRoute('cv_normalize');
  const messages = buildNormalizeMessages(rawText, fileName);
  const result = await callOpenRouterJsonWithFallback(messages, {
    model: route.modelId,
    fallbackModel: OPENROUTER_FALLBACK_MODEL,
    temperature: route.temperature,
    maxTokens: route.maxOutputTokens,
    jsonMode: true,
  });
  const coerced = coerceModelCvProfileV2(result.json, tier1V2);
  if (!coerced) return null;
  const verified = verifyExtractedCvProvenance(rawText, coerced, tier1V2);
  if (verified.experiences.length === 0 && tier1V2.experiences.length > 0) return null;
  return verified;
}

function shouldEscalateToTier2(mode: ParseMode, tier1V2: CvProfileV2): boolean {
  if (mode === 'tier1') return false;
  if (mode === 'deep') return true;
  return tier1V2.extractionAudit.coverageRatio < 0.88 || tier1V2.experiences.length === 0;
}

function withTier1Warning(v2: CvProfileV2, warning: string): CvProfileV2 {
  const warnings = [...new Set([...v2.extractionAudit.warnings, warning])];
  return { ...v2, extractionAudit: { ...v2.extractionAudit, warnings } };
}

async function resolveVerifiedProfile(
  input: ParsedRequestInput,
  ip: string,
): Promise<{ v2: CvProfileV2; cached: boolean }> {
  const tier1Dto = parseCvTier1(input.extractedPayload ?? input.rawText, input.fileName);
  const tier1V2 = verifyExtractedCvProvenance(input.rawText, cvProfileDtoToCanonicalV2(tier1Dto, 'tier1'));
  if (!shouldEscalateToTier2(input.mode, tier1V2)) return { v2: tier1V2, cached: false };
  const normalizedKey = sha256Hex(input.rawText.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim());
  const hit = deepCache.get(normalizedKey);
  if (hit) return { v2: hit, cached: true };
  if (!process.env.OPENROUTER_API_KEY?.trim()) {
    return { v2: input.mode === 'deep' ? withTier1Warning(tier1V2, 'Tier 2 AI normalization skipped (missing API key); using verified Tier 1.') : tier1V2, cached: false };
  }
  if (!checkWindowQuota(ipSlidingLog, ip, SLIDING_WINDOW_MS, SLIDING_MAX_AI) || !checkWindowQuota(ipFreeDeepLog, ip, FREE_CAP_WINDOW_MS, FREE_DEEP_CAP)) {
    return { v2: withTier1Warning(tier1V2, 'Free tier deep AI normalization cap reached; using verified Tier 1 extraction.'), cached: false };
  }
  try {
    recordWindowHit(ipSlidingLog, ip, SLIDING_WINDOW_MS);
    recordWindowHit(ipFreeDeepLog, ip, FREE_CAP_WINDOW_MS);
    const tier2V2 = await runTier2Normalization(input.rawText, input.fileName, tier1V2);
    if (!tier2V2) return { v2: withTier1Warning(tier1V2, 'Tier 2 output fell back to verified Tier 1 extraction.'), cached: false };
    setBoundedCache(normalizedKey, tier2V2);
    return { v2: tier2V2, cached: false };
  } catch {
    return { v2: withTier1Warning(tier1V2, 'Tier 2 AI normalization unavailable; using verified Tier 1 extraction.'), cached: false };
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const isJson = request.headers.get('content-type')?.toLowerCase().includes('application/json') ?? false;
    const parsed = isJson ? await parseJsonRequest(request) : await parseMultipartRequest(request);
    if (parsed instanceof Response) return parsed;
    const { v2, cached } = await resolveVerifiedProfile(parsed, extractClientIp(request));
    const baseCv = projectV2ToLegacyBaseCv(v2);
    const suggestedLoops = suggestLoopsFromBaseCv(baseCv);
    return Response.json({
      ok: true,
      parser: parsed.parser,
      charCount: parsed.rawText.length,
      tierUsed: v2.extractionAudit.tierUsed,
      cached,
      baseCv,
      v2,
      suggestedLoops,
    }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'PARSE_FAILED', message: 'Failed to read the uploaded file.' }, { status: 400 });
  }
}
