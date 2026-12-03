export const TELEMETRY_SCHEMA_VERSION = '2.0.0' as const;

export {
  REDACTED_VALUE,
  createLogger,
  createTraceId,
  isValidTraceId,
  redactPii,
  redactPiiString,
  type LogContext,
  type LogLevel,
  type LoggerOptions,
  type StructuredLogRecord,
  type StructuredLogger,
} from './logger';

export {
  captureServerEvent,
  createPostHogClient,
  createTraceContext,
  extractTraceIdFromTraceparent,
  isKillSwitchEnabled,
  shutdownPostHog,
  toTraceparentHeader,
  type CaptureEventInput,
  type LangfuseTraceContext,
  type PostHogConfig,
  type PostHogLike,
} from './posthog';
