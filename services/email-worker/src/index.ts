import { InboundEmailWebhookSchema, type InboundEmailWebhook } from '@ja/core/types';

export function parseInboundEmailEvent(payload: unknown): InboundEmailWebhook {
  return InboundEmailWebhookSchema.parse(payload);
}
