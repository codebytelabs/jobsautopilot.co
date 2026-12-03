import { describe, expect, it } from 'vitest';
import {
  REDACTED_VALUE,
  captureServerEvent,
  createLogger,
  createPostHogClient,
  createTraceContext,
  createTraceId,
  extractTraceIdFromTraceparent,
  isKillSwitchEnabled,
  isValidTraceId,
  redactPii,
  shutdownPostHog,
  toTraceparentHeader,
  type PostHogLike,
} from '../src/telemetry/index';
import {
  ATS_RATE_LIMIT_KEYS,
  WORKFLOW_EVENT_NAMES,
  createWorkflowBroker,
  resolveAtsRateLimitKey,
  type HatchetBrokerClient,
} from '../src/workflows/index';

const USER_UUID = '11111111-1111-4111-8111-111111111111';
const DOC_UUID = '22222222-2222-4222-8222-222222222222';
const SHA256_HEX = 'a'.repeat(64);

describe('Structured Telemetry Logger, PII Redaction & PostHog/Hatchet Contracts', () => {
  it('redacts raw_resume, email, phone, auth headers, cookies, tokens, SG NRIC, and US SSN before stdout emission', () => {
    const lines: string[] = [];
    const logger = createLogger({
      service: 'core-test',
      level: 'debug',
      writeLine: (line) => lines.push(line),
    });

    const child = logger.child({ request_id: 'req-123', trace_id: createTraceId() });
    child.info('Uploaded resume for jane.doe@example.com with NRIC S1234567A and SSN 123-45-6789', {
      email: 'jane.doe@example.com',
      phone: '+65 9123 4567',
      raw_resume: 'Jane Doe\njane.doe@example.com\nStaff Engineer at Acme Corp',
      authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.secret.sig',
      cookie: 'session=abc123',
      access_token: 'tok_live_987654',
      nested: {
        user_email: 'nested@example.com',
        rawResume: 'Confidential resume body',
        note: 'Contact +1-415-555-0199 or G7654321K',
        safe_doc_id: DOC_UUID,
      },
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0] ?? '{}') as {
      msg: string;
      context: Record<string, unknown>;
    };
    expect(parsed.msg).not.toContain('jane.doe@example.com');
    expect(parsed.msg).not.toContain('S1234567A');
    expect(parsed.msg).not.toContain('123-45-6789');
    expect(parsed.msg).toContain(REDACTED_VALUE);

    expect(parsed.context['email']).toBe(REDACTED_VALUE);
    expect(parsed.context['phone']).toBe(REDACTED_VALUE);
    expect(parsed.context['raw_resume']).toBe(REDACTED_VALUE);
    expect(parsed.context['authorization']).toBe(REDACTED_VALUE);
    expect(parsed.context['cookie']).toBe(REDACTED_VALUE);
    expect(parsed.context['access_token']).toBe(REDACTED_VALUE);

    const nested = parsed.context['nested'] as Record<string, unknown>;
    expect(nested['user_email']).toBe(REDACTED_VALUE);
    expect(nested['rawResume']).toBe(REDACTED_VALUE);
    expect(nested['note']).not.toContain('+1-415-555-0199');
    expect(nested['note']).not.toContain('G7654321K');
    expect(nested['safe_doc_id']).toBe(DOC_UUID);
    expect(isValidTraceId(String(parsed.context['trace_id']))).toBe(true);
  });

  it('handles circular references, Error objects, and disabled PostHog kill switches safely', async () => {
    const circular: Record<string, unknown> = { email: 'a@b.com' };
    circular['self'] = circular;
    const scrubbed = redactPii({
      err: new Error('Failed for S7654321Z'),
      circular,
    }) as { err: { message: string }; circular: { email: string; self: string } };
    expect(scrubbed.err.message).toBe(`Failed for ${REDACTED_VALUE}`);
    expect(scrubbed.circular.email).toBe(REDACTED_VALUE);
    expect(scrubbed.circular.self).toBe('[CIRCULAR]');

    const captured: Array<{ distinctId: string; event: string; properties?: Record<string, unknown> }> = [];
    const fakePostHog: PostHogLike = {
      capture: (msg) => captured.push(msg),
      isFeatureEnabled: async (key) => key === 'adapter_kill_switch:greenhouse',
      shutdown: async () => undefined,
    };

    const traceCtx = createTraceContext({ userId: USER_UUID });
    captureServerEvent(fakePostHog, {
      distinctId: USER_UUID,
      event: 'resume.uploaded',
      traceId: traceCtx.traceId,
      properties: { email: 'leak@example.com', document_id: DOC_UUID },
    });
    expect(captured[0]?.properties?.['email']).toBe(REDACTED_VALUE);
    expect(captured[0]?.properties?.['trace_id']).toBe(traceCtx.traceId);
    expect(await isKillSwitchEnabled(fakePostHog, 'adapter_kill_switch:greenhouse', USER_UUID)).toBe(true);
    expect(await isKillSwitchEnabled(fakePostHog, 'other_flag', USER_UUID, false)).toBe(false);

    const traceparent = toTraceparentHeader(traceCtx.traceId);
    expect(extractTraceIdFromTraceparent(traceparent)).toBe(traceCtx.traceId);

    const noopClient = createPostHogClient({ disabled: true });
    await shutdownPostHog(noopClient);
  });

  it('validates Hatchet workflow event contracts, propagates trace_id, and registers all 7 ATS rate limits', async () => {
    const pushedEvents: Array<{ type: string; input: unknown; metadata?: Record<string, string> }> = [];
    const upsertedLimits: Array<{ key: string; limit: number }> = [];

    const fakeHatchet: HatchetBrokerClient = {
      events: {
        push: async (type, input, options) => {
          pushedEvents.push({
            type,
            input,
            ...(options?.additionalMetadata !== undefined
              ? { metadata: options.additionalMetadata }
              : {}),
          });
          return { eventId: 'evt-1' };
        },
      },
      ratelimits: {
        upsert: async (opts) => {
          upsertedLimits.push({ key: opts.key, limit: opts.limit });
          return opts.key;
        },
      },
    };

    const broker = createWorkflowBroker(fakeHatchet);
    const traceId = createTraceId();
    const published = await broker.publishEvent(
      'resume.uploaded',
      {
        user_id: USER_UUID,
        document_id: DOC_UUID,
        storage_key: `users/${USER_UUID}/resumes/${DOC_UUID}.pdf`,
        mime_type: 'application/pdf',
        sha256: SHA256_HEX,
        size_bytes: 1024,
      },
      { traceId },
    );

    expect(published.traceId).toBe(traceId);
    expect(pushedEvents[0]?.metadata?.['trace_id']).toBe(traceId);
    expect((pushedEvents[0]?.input as { trace_id: string }).trace_id).toBe(traceId);

    const registered = await broker.ensureAtsRateLimits();
    expect(registered).toEqual(ATS_RATE_LIMIT_KEYS);
    expect(upsertedLimits).toHaveLength(7);
    expect(WORKFLOW_EVENT_NAMES).toHaveLength(13);
    expect(resolveAtsRateLimitKey('boards.greenhouse.io')).toBe('ats:greenhouse');
    expect(resolveAtsRateLimitKey('apply.workable.com')).toBe('ats:workable');
    expect(resolveAtsRateLimitKey('unknown.example.com')).toBeNull();
  });
});
