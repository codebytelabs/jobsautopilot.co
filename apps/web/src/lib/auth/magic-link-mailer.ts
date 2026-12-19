import { sendTransactionalEmail } from '../email/resend-client';

export interface MagicLinkMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
}

export interface ResendEmailSender {
  send(
    message: MagicLinkMessage,
  ): Promise<{ data: { id: string } | null; error: { message: string } | null }>;
}

const outbox: MagicLinkMessage[] = [];

export const stubResendSender: ResendEmailSender = {
  async send(message: MagicLinkMessage): Promise<{ data: { id: string }; error: null }> {
    outbox.push(message);
    return { data: { id: 'stubbed' }, error: null };
  },
};

export function magicLinkOutbox(): readonly MagicLinkMessage[] {
  return outbox;
}

export function magicLinkFromAddress(): string {
  return process.env.RESEND_FROM_EMAIL ?? 'JobsAutopilot <noreply@jobsautopilot.co>';
}

function buildMagicLinkHtml(url: string): string {
  const safeUrl = url
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
  <h1 style="font-size:18px;margin:0 0 8px;">Sign in to JobsAutopilot</h1>
  <p style="font-size:14px;color:#475569;margin:0 0 18px;">Use this single-use link within 15 minutes to open your workspace.</p>
  <a href="${safeUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">Sign in to JobsAutopilot</a>
</div>`;
}

export async function deliverMagicLink(data: {
  email: string;
  url: string;
  token: string;
}): Promise<void> {
  const from = magicLinkFromAddress();
  const subject = 'Your JobsAutopilot sign-in link';
  const text = `Sign in: ${data.url}`;
  const result = await sendTransactionalEmail({
    from,
    to: data.email,
    subject,
    html: buildMagicLinkHtml(data.url),
    text,
  });
  if (!result.ok) throw new Error(result.error ?? 'Magic link email was not accepted');
  if (result.deliveryMode === 'stub') {
    await stubResendSender.send({ from, to: data.email, subject, text });
  }
}
