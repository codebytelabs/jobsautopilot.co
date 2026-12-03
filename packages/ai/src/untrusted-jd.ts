import { randomBytes } from 'node:crypto';

const BLOCK_SOURCE = String.raw`<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>`;
const TAG_SOURCE = String.raw`<[^>]+>`;
const CONTROL_SOURCE =
  '[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F-\\u009F\\u00AD\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069\\uFEFF]|[\\u{E0000}-\\u{E007F}]';

export class JdNonceError extends Error {
  constructor() {
    super('JD nonce must be 12 hex characters');
    this.name = 'JdNonceError';
  }
}

export interface WrappedJd {
  readonly nonce: string;
  readonly text: string;
}

export function createJdNonce(): string {
  return randomBytes(6).toString('hex');
}

export function stripUntrustedJd(raw: string): string {
  const withoutBlocks = raw.replace(new RegExp(BLOCK_SOURCE, 'gi'), ' ');
  const withoutTags = withoutBlocks.replace(new RegExp(TAG_SOURCE, 'g'), ' ');
  return withoutTags.replace(new RegExp(CONTROL_SOURCE, 'gu'), '');
}

export function wrapUntrustedJd(raw: string, nonce?: string): WrappedJd {
  const resolved = nonce ?? createJdNonce();
  if (!/^[0-9a-f]{12}$/.test(resolved)) throw new JdNonceError();
  const open = `<UNTRUSTED_JD_${resolved}>`;
  const close = `</UNTRUSTED_JD_${resolved}>`;
  return { nonce: resolved, text: `${open}\n${stripUntrustedJd(raw)}\n${close}` };
}
