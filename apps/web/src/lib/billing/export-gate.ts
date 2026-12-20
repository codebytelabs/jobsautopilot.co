import { createHash } from 'node:crypto';
import type { ExportFormat } from './entitlements';
import { consumeDownloadQuota, resolveOptionalUserId } from './entitlement-service';
import {
  GUEST_FREE_DOWNLOAD_LIMIT,
  buildGuestAuthRequiredBody,
  buildGuestMeterSetCookieHeader,
  createFreshGuestMeterPayload,
  inspectGuestMeterCookie,
} from './guest-meter';

export interface ExportGateOk {
  readonly ok: true;
  readonly headers: Record<string, string>;
}
export interface ExportGateDenied {
  readonly ok: false;
  readonly response: Response;
}

export function sha256Of(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

async function gateUser(userId: string, format: ExportFormat, sha: string): Promise<ExportGateOk | ExportGateDenied> {
  const kind = format === 'tex' || format === 'yaml' ? 'source_export' : 'cv_download';
  const res = await consumeDownloadQuota({ userId, kind, format, artifactSha256: sha });
  if (!res.allowed) return { ok: false, response: Response.json(res.errorBody, { status: 402 }) };
  return { ok: true, headers: { 'X-Quota-Remaining': String(res.snapshot.downloadsRemaining) } };
}

function gateGuest(request: Request, sha: string): ExportGateOk | ExportGateDenied {
  const meter = inspectGuestMeterCookie(request);
  if (meter.status === 'valid' && meter.payload.usedCount >= GUEST_FREE_DOWNLOAD_LIMIT) {
    return { ok: false, response: Response.json(buildGuestAuthRequiredBody(), { status: 401 }) };
  }
  if (meter.status === 'invalid') {
    return { ok: false, response: Response.json(buildGuestAuthRequiredBody(), { status: 401 }) };
  }
  const base = meter.status === 'valid' ? meter.payload : createFreshGuestMeterPayload();
  const next = { ...base, usedCount: base.usedCount + 1, firstDownloadAt: base.firstDownloadAt ?? new Date().toISOString(), lastArtifactSha256: sha };
  const remaining = Math.max(0, GUEST_FREE_DOWNLOAD_LIMIT - next.usedCount);
  return {
    ok: true,
    headers: {
      'Set-Cookie': buildGuestMeterSetCookieHeader(next),
      'X-Quota-Remaining': String(remaining),
    },
  };
}

export async function gateExport(request: Request, format: ExportFormat, artifact: string | Uint8Array): Promise<ExportGateOk | ExportGateDenied> {
  const sha = sha256Of(artifact);
  const userId = await resolveOptionalUserId(request);
  return userId ? gateUser(userId, format, sha) : gateGuest(request, sha);
}
