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

export async function deliverMagicLink(data: {
  email: string;
  url: string;
  token: string;
}): Promise<void> {
  const result = await stubResendSender.send({
    from: magicLinkFromAddress(),
    to: data.email,
    subject: 'Your JobsAutopilot sign-in link',
    text: `Sign in: ${data.url}`,
  });
  if (result.error) throw new Error('Magic link email was not accepted');
}
