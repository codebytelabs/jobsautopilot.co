export interface TransactionalEmailInput {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly from?: string;
}

export interface TransactionalEmailResult {
  readonly ok: boolean;
  readonly deliveryMode: 'live' | 'stub';
  readonly id?: string;
  readonly error?: string;
}

export interface TransactionalOutboxEntry {
  readonly from: string;
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly sentAt: string;
}

export interface SendTransactionalOptions {
  readonly forceStub?: boolean;
}

const RESEND_API_URL = 'https://api.resend.com/emails';
const RESEND_TIMEOUT_MS = 8000;
const MAX_OUTBOX_ENTRIES = 100;
const outbox: TransactionalOutboxEntry[] = [];

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim() ?? '';
  return key.length > 0 && key !== 're_replace_me';
}

export function defaultFromAddress(): string {
  const from = process.env.RESEND_FROM_EMAIL?.trim() ?? '';
  return from.length > 0 ? from : 'JobsAutopilot <noreply@jobsautopilot.co>';
}

export function transactionalOutbox(): readonly TransactionalOutboxEntry[] {
  return outbox;
}

export function clearTransactionalOutbox(): void {
  outbox.length = 0;
}

function recordStubMessage(entry: TransactionalOutboxEntry): TransactionalEmailResult {
  if (outbox.length >= MAX_OUTBOX_ENTRIES) outbox.shift();
  outbox.push(entry);
  return { ok: true, deliveryMode: 'stub', id: 'stubbed' };
}

function extractResendError(payload: unknown, status: number): string {
  if (typeof payload === 'object' && payload !== null) {
    const rec = payload as Record<string, unknown>;
    if (typeof rec.message === 'string' && rec.message.trim()) return rec.message.trim();
    if (typeof rec.error === 'string' && rec.error.trim()) return rec.error.trim();
  }
  return `Resend API error (HTTP ${status})`;
}

async function postToResend(
  apiKey: string,
  from: string,
  msg: TransactionalEmailInput,
): Promise<TransactionalEmailResult> {
  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });
    const payload = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) {
      return { ok: false, deliveryMode: 'live', error: extractResendError(payload, res.status) };
    }
    const id = typeof payload?.id === 'string' ? payload.id : undefined;
    return id ? { ok: true, deliveryMode: 'live', id } : { ok: true, deliveryMode: 'live' };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Resend request failed';
    return { ok: false, deliveryMode: 'live', error: message };
  }
}

export async function sendTransactionalEmail(
  msg: TransactionalEmailInput,
  options?: SendTransactionalOptions,
): Promise<TransactionalEmailResult> {
  const from = msg.from?.trim() || defaultFromAddress();
  if (options?.forceStub || !isResendConfigured()) {
    return recordStubMessage({
      from,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      sentAt: new Date().toISOString(),
    });
  }
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? '';
  return postToResend(apiKey, from, msg);
}
