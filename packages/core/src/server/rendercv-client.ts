import { execFile } from 'node:child_process';
import { constants as fsConstants } from 'node:fs';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SANDBOX_TIMEOUT_MS = 9_000;
const CIRCUIT_COOLDOWN_MS = 60_000;
const LOCAL_TIMEOUT_MS = 30_000;
const TRIP_STATUSES = new Set([402, 502, 503]);

export type RenderCvSandboxKind = 'cv' | 'cover_letter' | 'typst';

export interface RenderCvSandboxRequest {
  readonly kind?: RenderCvSandboxKind;
  readonly yaml?: string;
  readonly typstSource?: string;
  readonly targetPages?: number;
  readonly paperSize?: 'letter' | 'A4';
}

export interface RenderCvSandboxResult {
  readonly pdfBytes: Uint8Array;
  readonly pageCount: number;
  readonly renderer: 'rendercv-typst';
}

let circuitOpenUntilMs = 0;
let circuitTargetUrl = '';

/** Resets the in-memory sandbox circuit breaker (primarily for tests). */
export function resetRenderCvSandboxCircuitBreaker(): void {
  circuitOpenUntilMs = 0;
  circuitTargetUrl = '';
}

function isCircuitOpen(url: string, nowMs: number = Date.now()): boolean {
  return circuitTargetUrl === url && nowMs < circuitOpenUntilMs;
}

function tripCircuit(url: string, nowMs: number = Date.now()): void {
  circuitTargetUrl = url;
  circuitOpenUntilMs = nowMs + CIRCUIT_COOLDOWN_MS;
}

function isPdfBuffer(bytes: Uint8Array): boolean {
  return (
    bytes.length > 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function buildCompileEndpoint(baseUrl: string, kind: RenderCvSandboxKind = 'cv'): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/compile') || trimmed.endsWith('/compile-typst')) return trimmed;
  return kind === 'typst' ? `${trimmed}/compile-typst` : `${trimmed}/compile`;
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = process.env.RENDERCV_SANDBOX_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function buildRequestBody(request: RenderCvSandboxRequest, legacyCompat: boolean): string {
  const paper = (request.paperSize ?? 'A4') === 'letter' ? 'letter' : 'a4';
  if (legacyCompat) {
    return JSON.stringify({ source: request.yaml ?? '', paper });
  }
  const body: Record<string, unknown> = {
    kind: request.kind ?? 'cv',
    paper,
  };
  if (request.yaml !== undefined) {
    body.yaml = request.yaml;
    body.source = request.yaml;
  }
  if (request.typstSource !== undefined) body.typstSource = request.typstSource;
  if (typeof request.targetPages === 'number') body.targetPages = request.targetPages;
  return JSON.stringify(body);
}

async function logSandboxHttpError(res: Response, endpoint: string): Promise<void> {
  let code = `http_${res.status}`;
  try {
    const raw = await res.text();
    if (raw) {
      const parsed = JSON.parse(raw) as { readonly detail?: unknown; readonly code?: unknown };
      if (typeof parsed.detail === 'string') code = parsed.detail;
      else if (typeof parsed.code === 'string') code = parsed.code;
    }
  } catch {
    // Preserve status code when error body is not JSON.
  }
  console.error(JSON.stringify({ event: 'rendercv_sandbox_error', status: res.status, code, endpoint }));
}

async function parseSandboxResponse(res: Response, endpoint: string): Promise<RenderCvSandboxResult | null> {
  if (!res.ok) {
    await logSandboxHttpError(res, endpoint);
    return null;
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/pdf')) {
    const pdfBytes = new Uint8Array(await res.arrayBuffer());
    return isPdfBuffer(pdfBytes) ? { pdfBytes, pageCount: 1, renderer: 'rendercv-typst' } : null;
  }
  const payload = (await res.json()) as { readonly pdf_base64?: unknown; readonly page_count?: unknown };
  if (typeof payload.pdf_base64 !== 'string' || payload.pdf_base64.length === 0) return null;
  const pdfBytes = new Uint8Array(Buffer.from(payload.pdf_base64, 'base64'));
  if (!isPdfBuffer(pdfBytes)) return null;
  const pageCount =
    typeof payload.page_count === 'number' && Number.isFinite(payload.page_count)
      ? Math.max(1, Math.round(payload.page_count))
      : 1;
  return { pdfBytes, pageCount, renderer: 'rendercv-typst' };
}

async function renderViaHttpSandbox(
  url: string,
  request: RenderCvSandboxRequest,
  legacyCompat: boolean,
): Promise<RenderCvSandboxResult | null> {
  if (isCircuitOpen(url)) return null;
  const endpoint = buildCompileEndpoint(url, legacyCompat ? 'cv' : (request.kind ?? 'cv'));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SANDBOX_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildHeaders(),
      body: buildRequestBody(request, legacyCompat),
      signal: controller.signal,
    });
    if (TRIP_STATUSES.has(res.status)) tripCircuit(url);
    return await parseSandboxResponse(res, endpoint);
  } catch (err) {
    tripCircuit(url);
    const message = err instanceof Error ? err.message : 'unknown_error';
    console.error(JSON.stringify({ event: 'rendercv_sandbox_request_failed', code: 'network_error', message, endpoint }));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveLocalRenderCvBin(): Promise<string | null> {
  const cwd = process.cwd();
  const candidates = [
    process.env.RENDERCV_BIN,
    path.resolve(cwd, '.venv/bin/rendercv'),
    path.resolve(cwd, '../.venv/bin/rendercv'),
    path.resolve(cwd, '../../.venv/bin/rendercv'),
  ].filter((item): item is string => Boolean(item));
  for (const candidate of candidates) {
    try {
      await access(candidate, fsConstants.X_OK);
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
}

async function renderViaLocalCli(yamlSource: string): Promise<RenderCvSandboxResult | null> {
  const bin = await resolveLocalRenderCvBin();
  if (!bin) return null;
  const workDir = await mkdtemp(path.join(os.tmpdir(), 'ja-rendercv-'));
  const inputName = 'cv_input.yaml';
  const outputName = 'cv_output.pdf';
  try {
    await writeFile(path.join(workDir, inputName), yamlSource, 'utf8');
    await execFileAsync(
      bin,
      ['render', inputName, '-q', '--pdf-path', outputName, '--dont-generate-markdown', '--dont-generate-html', '--dont-generate-png'],
      { cwd: workDir, timeout: LOCAL_TIMEOUT_MS },
    );
    const pdfBytes = new Uint8Array(await readFile(path.join(workDir, outputName)));
    return isPdfBuffer(pdfBytes) ? { pdfBytes, pageCount: 1, renderer: 'rendercv-typst' } : null;
  } catch {
    return null;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

/** Compiles CV YAML, cover letters, or Typst source via RenderCV+Typst sandbox; fails closed to null. */
export async function compileRenderCvSandbox(
  request: RenderCvSandboxRequest,
  legacyCompat: boolean = false,
): Promise<RenderCvSandboxResult | null> {
  if (typeof process === 'undefined') return null;
  const hasYaml = Boolean(request.yaml?.trim());
  const hasTypst = Boolean(request.typstSource?.trim());
  if (!hasYaml && !hasTypst) return null;

  const sandboxUrl = process.env.RENDERCV_SANDBOX_URL?.trim();
  if (sandboxUrl) {
    const remote = await renderViaHttpSandbox(sandboxUrl, request, legacyCompat);
    if (remote) return remote;
  }
  if (hasYaml && process.env.ENABLE_LOCAL_RENDERCV === 'true') {
    return renderViaLocalCli(request.yaml!);
  }
  return null;
}

/** Attempts PDF compilation via RenderCV HTTP sandbox or opt-in local CLI; fails closed to null. */
export async function tryRenderCvSandbox(
  yamlSource: string,
  paperSize: 'letter' | 'A4' = 'A4',
  options?: Omit<RenderCvSandboxRequest, 'yaml' | 'paperSize'>,
): Promise<Uint8Array | null> {
  if (!yamlSource.trim() || typeof process === 'undefined') return null;
  const result = await compileRenderCvSandbox(
    { ...options, yaml: yamlSource, paperSize },
    options === undefined,
  );
  return result?.pdfBytes ?? null;
}
