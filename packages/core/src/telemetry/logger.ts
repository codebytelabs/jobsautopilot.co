import { randomBytes } from 'node:crypto';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogContext = Readonly<Record<string, unknown>>;

export interface StructuredLogRecord {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly service: string;
  readonly msg: string;
  readonly context?: Record<string, unknown>;
}

export interface LoggerOptions {
  readonly service: string;
  readonly level?: LogLevel | undefined;
  readonly baseContext?: LogContext | undefined;
  readonly writeLine?: ((line: string) => void) | undefined;
}

export interface StructuredLogger {
  debug(msg: string, context?: LogContext): void;
  info(msg: string, context?: LogContext): void;
  warn(msg: string, context?: LogContext): void;
  error(msg: string, context?: LogContext): void;
  child(context: LogContext): StructuredLogger;
}

export const REDACTED_VALUE = '[REDACTED]' as const;

const LEVEL_WEIGHT: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const EXACT_SENSITIVE_KEYS = new Set([
  'email',
  'e_mail',
  'phone',
  'phone_number',
  'mobile',
  'raw_resume',
  'rawresume',
  'resume_text',
  'resumetext',
  'authorization',
  'cookie',
  'set_cookie',
  'access_token',
  'accesstoken',
  'refresh_token',
  'refreshtoken',
  'id_token',
  'idtoken',
  'api_key',
  'apikey',
  'secret',
  'secret_key',
  'password',
  'passwd',
  'ssn',
  'nric',
  'fin',
]);

const SENSITIVE_SUFFIXES = [
  '_email',
  '_phone',
  '_authorization',
  '_cookie',
  '_access_token',
  '_refresh_token',
  '_secret',
  '_password',
];

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const SG_NRIC_FIN_RE = /\b[STFGM]\d{7}[A-Z]\b/g;
const US_SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const BEARER_RE = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const INTL_PHONE_RE = /\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g;
const TRACE_ID_RE = /^[0-9a-f]{32}$/;
const MAX_REDACT_DEPTH = 10;

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const compact = normalized.replace(/_/g, '');
  if (EXACT_SENSITIVE_KEYS.has(normalized) || EXACT_SENSITIVE_KEYS.has(compact)) {
    return true;
  }
  return SENSITIVE_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
}

export function redactPiiString(value: string): string {
  return value
    .replace(BEARER_RE, `Bearer ${REDACTED_VALUE}`)
    .replace(EMAIL_RE, REDACTED_VALUE)
    .replace(SG_NRIC_FIN_RE, REDACTED_VALUE)
    .replace(US_SSN_RE, REDACTED_VALUE)
    .replace(INTL_PHONE_RE, REDACTED_VALUE);
}

function redactRecord(
  record: Record<string, unknown>,
  seen: WeakSet<object>,
  depth: number,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(record)) {
    out[key] = isSensitiveKey(key) ? REDACTED_VALUE : redactPii(val, seen, depth + 1);
  }
  return out;
}

export function redactPii(
  value: unknown,
  seen: WeakSet<object> = new WeakSet(),
  depth = 0,
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactPiiString(value);
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return { name: value.name, message: redactPiiString(value.message) };
  }
  if (depth >= MAX_REDACT_DEPTH) return '[MAX_DEPTH]';
  if (seen.has(value)) return '[CIRCULAR]';
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => redactPii(item, seen, depth + 1));
  }
  return redactRecord(value as Record<string, unknown>, seen, depth);
}

export function createTraceId(): string {
  return randomBytes(16).toString('hex');
}

export function isValidTraceId(traceId: string): boolean {
  return TRACE_ID_RE.test(traceId);
}

function writeStdoutLine(line: string): void {
  process.stdout.write(`${line}\n`);
}

function buildLogPayload(
  level: LogLevel,
  service: string,
  msg: string,
  mergedContext: Record<string, unknown>,
): StructuredLogRecord {
  const scrubbedMsg = redactPiiString(msg);
  if (Object.keys(mergedContext).length === 0) {
    return { timestamp: new Date().toISOString(), level, service, msg: scrubbedMsg };
  }
  const safeContext = redactPii(mergedContext) as Record<string, unknown>;
  return {
    timestamp: new Date().toISOString(),
    level,
    service,
    msg: scrubbedMsg,
    context: safeContext,
  };
}

export function createLogger(options: LoggerOptions): StructuredLogger {
  const minLevel = options.level ?? 'info';
  const base = options.baseContext ?? {};
  const sink = options.writeLine ?? writeStdoutLine;

  const emit = (level: LogLevel, msg: string, context?: LogContext): void => {
    if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[minLevel]) return;
    const merged: Record<string, unknown> = { ...base, ...(context ?? {}) };
    const record = buildLogPayload(level, options.service, msg, merged);
    sink(JSON.stringify(record));
  };

  return {
    debug: (msg: string, context?: LogContext): void => emit('debug', msg, context),
    info: (msg: string, context?: LogContext): void => emit('info', msg, context),
    warn: (msg: string, context?: LogContext): void => emit('warn', msg, context),
    error: (msg: string, context?: LogContext): void => emit('error', msg, context),
    child: (context: LogContext): StructuredLogger =>
      createLogger({
        service: options.service,
        level: minLevel,
        baseContext: { ...base, ...context },
        writeLine: sink,
      }),
  };
}
