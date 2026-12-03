import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from "../../../../../lib/auth/tenant-context";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;
const PDF_MIME = "application/pdf";
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;

type Tenant = { userId: string; requestId: string };
type ResumeFile = { bytes: Uint8Array; mime: string; filename: string };

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => uploadCv(req, ctx));
}

async function uploadCv(req: Request, ctx: Tenant): Promise<Response> {
  const file = await readResumeFile(req);
  if (file instanceof Response) {
    return file;
  }
  const uploadId = crypto.randomUUID();
  const token = signInternalEngineJwt(ctx.userId, ctx.requestId);
  const upstream = await postResume(file, uploadId, token);
  if (!upstream.ok) {
    return relayError(upstream);
  }
  const confirmed = readUploadId(await readJson(upstream)) ?? uploadId;
  return Response.json({ uploadId: confirmed }, { status: 201 });
}

async function readResumeFile(req: Request): Promise<ResumeFile | Response> {
  const entry = (await req.formData()).get("file");
  if (!(entry instanceof File)) {
    return jsonError("missing_file", 400);
  }
  if (entry.size <= 0 || entry.size > MAX_BYTES) {
    return jsonError(entry.size <= 0 ? "empty_file" : "file_too_large", 400);
  }
  const bytes = new Uint8Array(await entry.arrayBuffer());
  const code = validateMimeAndMagic(entry.type, bytes);
  if (code !== null) {
    return jsonError(code, 400);
  }
  return { bytes, mime: entry.type, filename: entry.name.trim() || defaultName(entry.type) };
}

function validateMimeAndMagic(mime: string, bytes: Uint8Array): string | null {
  if (mime === PDF_MIME) {
    return startsWith(bytes, PDF_MAGIC) ? null : "unsupported_signature";
  }
  if (mime === DOCX_MIME) {
    return startsWith(bytes, ZIP_MAGIC) ? null : "unsupported_signature";
  }
  return "unsupported_mime";
}

function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  if (bytes.byteLength < magic.length) {
    return false;
  }
  for (let index = 0; index < magic.length; index += 1) {
    const expected = magic.at(index);
    if (expected === undefined || bytes.at(index) !== expected) {
      return false;
    }
  }
  return true;
}

async function postResume(file: ResumeFile, uploadId: string, token: string): Promise<Response> {
  const body = new FormData();
  body.append("file", resumeBlob(file.bytes, file.mime), file.filename);
  body.append("upload_id", uploadId);
  try {
    return await fetch(`${engineBaseUrl()}/internal/resumes/parse`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
    });
  } catch {
    return jsonError("engine_unreachable", 502);
  }
}

async function relayError(upstream: Response): Promise<Response> {
  const payload = await readJson(upstream);
  if (isRecord(payload) && typeof payload.error === "string") {
    return Response.json({ error: payload.error }, { status: upstream.status });
  }
  return jsonError("engine_rejected", upstream.status);
}

function readUploadId(payload: unknown): string | null {
  if (!isRecord(payload) || typeof payload.upload_id !== "string") {
    return null;
  }
  return payload.upload_id;
}

function resumeBlob(bytes: Uint8Array, mime: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

function defaultName(mime: string): string {
  return mime === DOCX_MIME ? "resume.docx" : "resume.pdf";
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/$/, "");
  }
  return "http://127.0.0.1:8000";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return JSON.parse(await response.text()) as unknown;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status });
}
