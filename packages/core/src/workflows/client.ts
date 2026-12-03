import Hatchet, { RateLimitDuration } from '@hatchet-dev/typescript-sdk';

export type HatchetPushOptions = Parameters<Hatchet['events']['push']>[2];
import { createTraceId, isValidTraceId } from '../telemetry/logger';
import {
  ATS_RATE_LIMIT_DEFAULTS,
  ATS_RATE_LIMIT_KEYS,
  parseWorkflowEventPayload,
  type AtsRateLimitConfig,
  type AtsRateLimitKey,
  type WorkflowEventName,
  type WorkflowEventPayloadMap,
} from './events';

export type HatchetTlsStrategy = 'none' | 'tls' | 'mtls';

export interface HatchetConfig {
  readonly token: string;
  readonly hostPort: string;
  readonly tlsStrategy: HatchetTlsStrategy;
  readonly namespace?: string | undefined;
}

export interface HatchetBrokerClient {
  readonly events: {
    push<T>(type: string, input: T, options?: HatchetPushOptions): Promise<unknown>;
  };
  readonly ratelimits: {
    upsert(opts: { key: string; limit: number; duration?: RateLimitDuration }): Promise<string>;
  };
}

export interface PublishWorkflowEventOptions {
  readonly traceId?: string | undefined;
  readonly additionalMetadata?: Readonly<Record<string, string>> | undefined;
  readonly priority?: number | undefined;
  readonly scope?: string | undefined;
}

export interface PublishedWorkflowEvent<K extends WorkflowEventName> {
  readonly eventName: K;
  readonly traceId: string;
  readonly payload: WorkflowEventPayloadMap[K];
  readonly result: unknown;
}

const DURATION_TO_PROTO: Readonly<Record<AtsRateLimitConfig['duration'], RateLimitDuration>> = {
  SECOND: RateLimitDuration.SECOND,
  MINUTE: RateLimitDuration.MINUTE,
  HOUR: RateLimitDuration.HOUR,
};

function parseTlsStrategy(raw: string | undefined): HatchetTlsStrategy {
  if (raw === 'tls' || raw === 'mtls' || raw === 'none') return raw;
  return 'none';
}

export function loadHatchetConfigFromEnv(
  env: Readonly<Record<string, string | undefined>> = process.env,
): HatchetConfig {
  const token = env['HATCHET_CLIENT_TOKEN'] ?? '';
  const hostPort = env['HATCHET_CLIENT_HOST_PORT'] ?? 'localhost:7070';
  const tlsStrategy = parseTlsStrategy(env['HATCHET_CLIENT_TLS_STRATEGY']);
  const namespace = env['HATCHET_CLIENT_NAMESPACE'];
  return {
    token,
    hostPort,
    tlsStrategy,
    ...(namespace !== undefined && namespace.length > 0 ? { namespace } : {}),
  };
}

export function createHatchetClient(config: HatchetConfig = loadHatchetConfigFromEnv()): Hatchet {
  if (!config.token || config.token.includes('replace_from')) {
    throw new Error('HATCHET_CLIENT_TOKEN must be configured with a valid Hatchet API token.');
  }
  return Hatchet.init({
    token: config.token,
    host_port: config.hostPort,
    tls_config: { tls_strategy: config.tlsStrategy },
    ...(config.namespace !== undefined ? { namespace: config.namespace } : {}),
  });
}

function resolveEventTraceId(
  payloadTraceId: string | undefined,
  optionTraceId: string | undefined,
): string {
  const candidate = optionTraceId ?? payloadTraceId;
  if (candidate && isValidTraceId(candidate)) return candidate;
  return createTraceId();
}

export class HatchetWorkflowBroker {
  private readonly client: HatchetBrokerClient;

  constructor(client: HatchetBrokerClient) {
    this.client = client;
  }

  async publishEvent<K extends WorkflowEventName>(
    eventName: K,
    payload: WorkflowEventPayloadMap[K],
    options?: PublishWorkflowEventOptions,
  ): Promise<PublishedWorkflowEvent<K>> {
    const validated = parseWorkflowEventPayload(eventName, payload);
    const traceId = resolveEventTraceId(validated.trace_id, options?.traceId);
    const enrichedPayload: WorkflowEventPayloadMap[K] = {
      ...validated,
      trace_id: traceId,
    };
    const pushOptions: HatchetPushOptions = {
      additionalMetadata: {
        ...(options?.additionalMetadata ?? {}),
        trace_id: traceId,
      },
      ...(options?.priority !== undefined ? { priority: options.priority } : {}),
      ...(options?.scope !== undefined ? { scope: options.scope } : {}),
    };
    const result = await this.client.events.push(eventName, enrichedPayload, pushOptions);
    return { eventName, traceId, payload: enrichedPayload, result };
  }

  async ensureAtsRateLimits(
    overrides?: Partial<Readonly<Record<AtsRateLimitKey, number>>>,
  ): Promise<readonly AtsRateLimitKey[]> {
    const upserted: AtsRateLimitKey[] = [];
    for (const key of ATS_RATE_LIMIT_KEYS) {
      const defaults = ATS_RATE_LIMIT_DEFAULTS[key];
      const limit = overrides?.[key] ?? defaults.limit;
      await this.client.ratelimits.upsert({
        key,
        limit,
        duration: DURATION_TO_PROTO[defaults.duration],
      });
      upserted.push(key);
    }
    return upserted;
  }
}

export function createWorkflowBroker(client: HatchetBrokerClient): HatchetWorkflowBroker {
  return new HatchetWorkflowBroker(client);
}
