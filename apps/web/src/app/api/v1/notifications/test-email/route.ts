import { z } from 'zod';
import { buildMatchDigestEmail } from '../../../../../lib/email/digest-builder';
import { checkTestEmailRateLimit, extractClientIp } from '../../../../../lib/email/rate-limit';
import { isResendConfigured, sendTransactionalEmail } from '../../../../../lib/email/resend-client';

export const dynamic = 'force-dynamic';

const digestJobSchema = z.object({
  title: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(100),
  matchScore: z.number().min(0).max(100),
  sourceUrl: z
    .string()
    .trim()
    .url()
    .refine((value) => value.startsWith('https://') || value.startsWith('http://'), {
      message: 'Job sourceUrl must use http or https',
    }),
  postedAgo: z.string().trim().max(40).optional(),
});

const testEmailSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  roleTitle: z.string().trim().min(1).max(80).optional(),
  jobs: z.array(digestJobSchema).max(10).optional(),
});

type TestEmailPayload = z.infer<typeof testEmailSchema>;

async function parseTestEmailRequest(
  request: Request,
): Promise<{ ok: true; data: TestEmailPayload } | { ok: false; error: string }> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return { ok: false, error: 'Invalid JSON request body' };
  }
  const parsed = testEmailSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid email request' };
  }
  return { ok: true, data: parsed.data };
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await parseTestEmailRequest(request);
  if (!parsed.ok) {
    return Response.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const { email, roleTitle, jobs } = parsed.data;
  const limit = checkTestEmailRateLimit(email, extractClientIp(request));
  if (!limit.allowed) {
    return Response.json(
      { ok: false, error: 'Rate limit exceeded. Try again in a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const digest = buildMatchDigestEmail({ roleTitle, jobs });
  const sendResult = await sendTransactionalEmail({
    to: email,
    subject: digest.subject,
    html: digest.html,
    text: digest.text,
  });

  if (!sendResult.ok) {
    return Response.json(
      { ok: false, deliveryMode: sendResult.deliveryMode, error: sendResult.error ?? 'Delivery failed' },
      { status: 502 },
    );
  }

  return Response.json({
    ok: true,
    deliveryMode: sendResult.deliveryMode,
    recipient: email,
    subject: digest.subject,
    sampleCount: digest.jobCount,
    configured: isResendConfigured(),
  });
}
