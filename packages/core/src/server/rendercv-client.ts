import { execFile } from 'node:child_process';
import { constants as fsConstants } from 'node:fs';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SANDBOX_TIMEOUT_MS = 10_000;
const LOCAL_TIMEOUT_MS = 30_000;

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

function buildCompileEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/compile') ? trimmed : `${trimmed}/compile`;
}

async function parseSandboxResponse(res: Response): Promise<Uint8Array | null> {
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/pdf')) {
    const bytes = new Uint8Array(await res.arrayBuffer());
    return isPdfBuffer(bytes) ? bytes : null;
  }
  const payload = (await res.json()) as { readonly pdf_base64?: unknown };
  if (typeof payload.pdf_base64 !== 'string' || payload.pdf_base64.length === 0) return null;
  const bytes = new Uint8Array(Buffer.from(payload.pdf_base64, 'base64'));
  return isPdfBuffer(bytes) ? bytes : null;
}

async function renderViaHttpSandbox(
  url: string,
  yamlSource: string,
  paperSize: 'letter' | 'A4',
): Promise<Uint8Array | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SANDBOX_TIMEOUT_MS);
  try {
    const res = await fetch(buildCompileEndpoint(url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: yamlSource,
        paper: paperSize === 'letter' ? 'letter' : 'a4',
      }),
      signal: controller.signal,
    });
    return await parseSandboxResponse(res);
  } catch {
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

async function renderViaLocalCli(yamlSource: string): Promise<Uint8Array | null> {
  const bin = await resolveLocalRenderCvBin();
  if (!bin) return null;
  const workDir = await mkdtemp(path.join(os.tmpdir(), 'ja-rendercv-'));
  const inputName = 'cv_input.yaml';
  const outputName = 'cv_output.pdf';
  try {
    await writeFile(path.join(workDir, inputName), yamlSource, 'utf8');
    await execFileAsync(
      bin,
      [
        'render',
        inputName,
        '-q',
        '--pdf-path',
        outputName,
        '--dont-generate-markdown',
        '--dont-generate-html',
        '--dont-generate-png',
      ],
      { cwd: workDir, timeout: LOCAL_TIMEOUT_MS },
    );
    const bytes = new Uint8Array(await readFile(path.join(workDir, outputName)));
    return isPdfBuffer(bytes) ? bytes : null;
  } catch {
    return null;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

/** Attempts PDF compilation via RenderCV HTTP sandbox or opt-in local CLI; fails closed to null. */
export async function tryRenderCvSandbox(
  yamlSource: string,
  paperSize: 'letter' | 'A4' = 'A4',
): Promise<Uint8Array | null> {
  if (!yamlSource.trim() || typeof process === 'undefined') return null;
  const sandboxUrl = process.env.RENDERCV_SANDBOX_URL;
  if (sandboxUrl) {
    const remoteBytes = await renderViaHttpSandbox(sandboxUrl, yamlSource, paperSize);
    if (remoteBytes) return remoteBytes;
  }
  if (process.env.ENABLE_LOCAL_RENDERCV === 'true') {
    return renderViaLocalCli(yamlSource);
  }
  return null;
}
