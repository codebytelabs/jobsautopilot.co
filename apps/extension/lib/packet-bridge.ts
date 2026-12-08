import {
  AnswerVaultSchema,
  BaseCvProfileSchema,
  PortalJobSchema,
  RestitchedCvPacketSchema,
  type AnswerVault,
  type BaseCvProfile,
  type PortalJob,
  type RestitchedCvPacket,
} from '@ja/core/types';
import { z } from 'zod';

export const PACKET_BRIDGE_SOURCE = 'jobsautopilot-web' as const;
export const PACKET_BRIDGE_TYPE = 'JA_STAGE_APPLICATION_PACKET' as const;
export const EXTENSION_PING_TYPE = 'JA_EXTENSION_PING' as const;
export const EXTENSION_PONG_TYPE = 'JA_EXTENSION_PONG' as const;
export const EXTENSION_VERSION = '0.1.0' as const;
export const SUPPORTED_ATS_COUNT = 112 as const;

export interface ExtensionPingMessage {
  readonly type: 'JA_EXTENSION_PING';
  readonly nonce: string;
}

export interface ExtensionPongMessage {
  readonly type: 'JA_EXTENSION_PONG';
  readonly nonce: string;
  readonly version: string;
  readonly hitlEnforced: true;
  readonly supportedAtsCount: number;
}

export interface StagedApplicationPacket {
  job: PortalJob;
  packet: RestitchedCvPacket;
  answerVault: AnswerVault;
  baseCv?: BaseCvProfile;
}

const pingSchema = z.object({
  type: z.literal(EXTENSION_PING_TYPE),
  nonce: z.string().min(1),
});

const envelopeSchema = z.object({
  source: z.literal(PACKET_BRIDGE_SOURCE),
  type: z.literal(PACKET_BRIDGE_TYPE),
  payload: z.object({
    job: PortalJobSchema,
    packet: RestitchedCvPacketSchema,
    answerVault: AnswerVaultSchema,
    baseCv: BaseCvProfileSchema.optional(),
  }),
});

export function parseStagedPacketFromMessage(
  event: MessageEvent,
  allowedOrigin: string,
): StagedApplicationPacket | null {
  if (event.origin !== allowedOrigin) return null;
  const parsed = envelopeSchema.safeParse(event.data);
  if (!parsed.success) return null;
  return parsed.data.payload;
}

export function resolveContactAndVaultValue(
  blob: string,
  vault: AnswerVault,
  basics?: { fullName: string; email: string; phone?: string },
  baseName?: string,
): string | null {
  const name = basics?.fullName ?? baseName;
  if (name && /\b(full\s*)?name\b/.test(blob)) return name;
  if (basics && /\bemail\b/.test(blob)) return basics.email;
  if (basics?.phone && /\b(phone|mobile|tel)\b/.test(blob)) return basics.phone;
  if (/\b(linkedin|linked\s*in)\b/.test(blob) && vault.linkedinUrl.trim()) return vault.linkedinUrl;
  if (/\b(github|git\s*hub)\b/.test(blob) && vault.githubUrl.trim()) return vault.githubUrl;
  if (/\b(portfolio|personal\s*site|website)\b/.test(blob) && vault.portfolioUrl.trim()) return vault.portfolioUrl;
  if (/\b(notice\s*period|start\s*date|availability)\b/.test(blob) && vault.noticePeriodLabel.trim()) {
    return vault.noticePeriodLabel;
  }
  if (/\b(work\s*auth(orization)?|authorized\s*to\s*work|visa|sponsorship)\b/.test(blob) && vault.workAuthorizationSummary.trim()) {
    return vault.workAuthorizationSummary;
  }
  if (/\b(salary|compensation|pay\s*expectation)\b/.test(blob) && vault.compensationExpectation.trim()) {
    return vault.compensationExpectation;
  }
  return null;
}

export function buildExtensionPong(nonce: string): ExtensionPongMessage {
  return {
    type: EXTENSION_PONG_TYPE,
    nonce,
    version: EXTENSION_VERSION,
    hitlEnforced: true,
    supportedAtsCount: SUPPORTED_ATS_COUNT,
  };
}

export function attachExtensionPingListener(allowedOrigin?: string): () => void {
  if (typeof window === 'undefined') return (): void => undefined;
  const expectedOrigin = allowedOrigin ?? window.location.origin;
  const onMessage = (event: MessageEvent): void => {
    if (expectedOrigin !== '*' && event.origin !== expectedOrigin) return;
    const parsed = pingSchema.safeParse(event.data);
    if (!parsed.success) return;
    const targetOrigin = expectedOrigin && expectedOrigin !== 'null' ? expectedOrigin : '*';
    window.postMessage(buildExtensionPong(parsed.data.nonce), targetOrigin);
  };
  window.addEventListener('message', onMessage);
  return (): void => {
    window.removeEventListener('message', onMessage);
  };
}

if (typeof window !== 'undefined') {
  attachExtensionPingListener();
}
