import type { InboundEmailWebhook } from '@ja/core/types';
import { InboundEmailWebhookSchema } from '@ja/core/types';
import { classifyInboundEmail, type ClassifyInput, type InboundEmailClass } from './classifier';

export { classifyInboundEmail, type ClassifyInput, type InboundEmailClass };

export type SignedInboundPayload = InboundEmailWebhook & {
  webhook_timestamp: string;
  classification: InboundEmailClass | null;
};

export function buildInboundWebhookPayload(
  fields: InboundEmailWebhook & { webhook_timestamp: string },
  classification: InboundEmailClass | null,
): SignedInboundPayload {
  const parsed = InboundEmailWebhookSchema.parse(fields);
  return { ...parsed, webhook_timestamp: fields.webhook_timestamp, classification };
}

export async function signWebhookBody(rawBody: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  return `sha256=${bufToHex(digest)}`;
}

export function parseInboundEmailEvent(payload: unknown): InboundEmailWebhook {
  return InboundEmailWebhookSchema.parse(payload);
}

function bufToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}