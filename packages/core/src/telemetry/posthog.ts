import { randomBytes } from 'node:crypto';
import { PostHog } from 'posthog-node';
import { createTraceId, isValidTraceId, redactPii } from './logger';

export interface PostHogConfig {
  readonly apiKey?: string | undefined;
  readonly host?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly flushAt?: number | undefined;
  readonly flushInterval?: number | undefined;
}

export interface PostHogLike {
  capture(message: {
    distinctId: string;
    event: string;
    properties?: Record<string, unknown>;
  }): void;
  isFeatureEnabled(key: string, distinctId: string): Promise<boolean | undefined>;
  shutdown(): Promise<void>;
}

export interface CaptureEventInput {
  readonly distinctId: string;
  readonly event: string;
  readonly properties?: Readonly<Record<string, unknown>> | undefined;
  readonly traceId?: string | undefined;
}

export interface LangfuseTraceContext {
  readonly traceId: string;
  readonly parentSpanId?: string | undefined;
  readonly userId?: string | undefined;
  readonly sessionId?: string | undefined;
}

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/i;

function createNoopPostHogClient(): PostHogLike {
  return {
    capture: (): void => undefined,
    isFeatureEnabled: async (): Promise<boolean | undefined> => undefined,
    shutdown: async (): Promise<void> => undefined,
  };
}

export function createPostHogClient(config?: PostHogConfig): PostHogLike {
  const apiKey =
    config?.apiKey ??
    process.env['POSTHOG_API_KEY'] ??
    process.env['NEXT_PUBLIC_POSTHOG_KEY'] ??
    '';
  const isPlaceholder = apiKey.length === 0 || apiKey.includes('replace_me');
  if (config?.disabled === true || isPlaceholder) {
    return createNoopPostHogClient();
  }
  const host =
    config?.host ??
    process.env['NEXT_PUBLIC_POSTHOG_HOST'] ??
    'https://us.i.posthog.com';
  return new PostHog(apiKey, {
    host,
    flushAt: config?.flushAt ?? 20,
    flushInterval: config?.flushInterval ?? 10000,
    disabled: false,
  });
}

export function captureServerEvent(client: PostHogLike, input: CaptureEventInput): void {
  const scrubbed = redactPii(input.properties ?? {}) as Record<string, unknown>;
  const traceId =
    input.traceId && isValidTraceId(input.traceId) ? input.traceId : createTraceId();
  client.capture({
    distinctId: input.distinctId,
    event: input.event,
    properties: { ...scrubbed, trace_id: traceId },
  });
}

export async function isKillSwitchEnabled(
  client: PostHogLike,
  flagKey: string,
  distinctId: string,
  defaultValue = false,
): Promise<boolean> {
  try {
    const enabled = await client.isFeatureEnabled(flagKey, distinctId);
    return enabled ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

export async function shutdownPostHog(client: PostHogLike): Promise<void> {
  await client.shutdown();
}

export function createTraceContext(input?: Partial<LangfuseTraceContext>): LangfuseTraceContext {
  const traceId =
    input?.traceId && isValidTraceId(input.traceId) ? input.traceId : createTraceId();
  const context: LangfuseTraceContext = {
    traceId,
    ...(input?.parentSpanId !== undefined ? { parentSpanId: input.parentSpanId } : {}),
    ...(input?.userId !== undefined ? { userId: input.userId } : {}),
    ...(input?.sessionId !== undefined ? { sessionId: input.sessionId } : {}),
  };
  return context;
}

export function toTraceparentHeader(traceId: string, spanId?: string): string {
  const resolvedTraceId = isValidTraceId(traceId) ? traceId : createTraceId();
  const resolvedSpanId =
    spanId && /^[0-9a-f]{16}$/.test(spanId) ? spanId : randomBytes(8).toString('hex');
  return `00-${resolvedTraceId}-${resolvedSpanId}-01`;
}

export function extractTraceIdFromTraceparent(header: string | undefined): string | null {
  if (!header) return null;
  const match = TRACEPARENT_RE.exec(header.trim());
  const traceId = match?.[1]?.toLowerCase();
  if (!traceId || traceId === '0'.repeat(32)) return null;
  return traceId;
}
