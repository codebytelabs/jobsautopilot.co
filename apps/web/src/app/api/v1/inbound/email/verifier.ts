import { lookupInboundUserId } from '@ja/db';
import { InboundEmailWebhookSchema } from '@ja/core/types';
import { z } from 'zod';

const REPLAY_WINDOW_MS = 5 * 60 * 1000;

export const WebhookBodySchema = InboundEmailWebhookSchema.extend({
  webhook_timestamp: z.string().datetime(),
  classification: z
    .enum(['applied_confirmed', 'screening', 'assessment', 'interview', 'offer', 'rejected'])
    .nullable()
    .optional(),
});

export type InboundDedupeStore = {
  has: (key: string) => boolean;
  add: (key: string) => void;
};

export function inboundDedupeKey(userId: string, messageId: string): string {
  return `${userId}::${messageId}`;
}

export function createInboundDedupeStore(): InboundDedupeStore {
  const seen = new Set<string>();
  return {
    has: (key) => seen.has(key),
    add: (key) => {
      seen.add(key);
    },
  };
}

export function passesEmailAuth(spfPass: boolean, dkimPass: boolean): boolean {
  return spfPass || dkimPass;
}

export function isWithinReplayWindow(webhookTimestamp: string, nowMs: number): boolean {
  const issued = Date.parse(webhookTimestamp);
  if (Number.isNaN(issued)) return false;
  return nowMs - issued <= REPLAY_WINDOW_MS && issued <= nowMs + 30_000;
}

export async function verifyWebhookHmac(
  rawBody: string,
  signature: string | null,
  secret: string,
): Promise<boolean> {
  if (!signature) return false;
  const normalized = signature.startsWith('sha256=') ? signature.slice(7) : signature;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  return timingSafeHexEqual(bufToHex(digest), normalized);
}

export type InboundUserLookup = (token: string) => Promise<string | null>;

async function lookupFromWebhookRole(token: string): Promise<string | null> {
  const url = process.env['INBOUND_WEBHOOK_DATABASE_URL'];
  if (!url) return null;
  return lookupInboundUserId(url, token);
}

export async function resolveInboundUserId(
  uidToken: string,
  lookup: InboundUserLookup = lookupFromWebhookRole,
): Promise<string | null> {
  if (!uidToken) return null;
  return lookup(uidToken);
}

export type WebhookParse =
  | { ok: true; data: z.infer<typeof WebhookBodySchema> }
  | { ok: false; status: number; code: string; message: string };

export function parseWebhookBody(rawBody: string): WebhookParse {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return { ok: false, status: 400, code: 'INBOUND_JSON_INVALID', message: 'Body must be valid JSON.' };
  }
  const parsed = WebhookBodySchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      ok: false,
      status: 422,
      code: 'INBOUND_PAYLOAD_INVALID',
      message: 'Webhook payload failed validation.',
    };
  }
  return { ok: true, data: parsed.data };
}

function bufToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}
