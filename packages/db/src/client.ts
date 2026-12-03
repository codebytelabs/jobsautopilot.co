import { type ExtractTablesWithRelations, sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase, type NodePgTransaction } from 'drizzle-orm/node-postgres';
import pg, { type PoolConfig } from 'pg';
import * as schema from './schema/index';

const { Pool } = pg;

export type DbSchema = typeof schema;
export type AppDatabase = NodePgDatabase<DbSchema>;
export type TenantTransaction = NodePgTransaction<DbSchema, ExtractTablesWithRelations<DbSchema>>;
export type TenantExecutor = AppDatabase | TenantTransaction;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let singletonPool: pg.Pool | null = null;
let singletonDb: AppDatabase | null = null;

function assertValidUserId(userId: string): void {
  if (!UUID_RE.test(userId)) {
    throw new Error('Invalid tenant userId UUID');
  }
}

function assertValidDocumentId(docId: string): void {
  if (!UUID_RE.test(docId)) {
    throw new Error('Invalid tailored document UUID');
  }
}

export function createPool(
  connectionString?: string,
  config?: Omit<PoolConfig, 'connectionString'>,
): pg.Pool {
  const url = connectionString ?? process.env['DATABASE_URL'];
  if (!url) {
    throw new Error('DATABASE_URL is required to initialize PostgreSQL pool');
  }
  return new Pool({
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ...config,
    connectionString: url,
  });
}

export function createDb(pool: pg.Pool): AppDatabase {
  return drizzle(pool, { schema });
}

export function getPool(): pg.Pool {
  if (!singletonPool) {
    singletonPool = createPool();
  }
  return singletonPool;
}

export function getDb(): AppDatabase {
  if (!singletonDb) {
    singletonDb = createDb(getPool());
  }
  return singletonDb;
}

export async function closeDb(): Promise<void> {
  if (singletonPool) {
    await singletonPool.end();
    singletonPool = null;
    singletonDb = null;
  }
}

export async function withTenantContext<T>(
  userId: string,
  fn: (tx: TenantTransaction) => Promise<T>,
  database?: AppDatabase,
): Promise<T> {
  assertValidUserId(userId);
  const targetDb = database ?? getDb();
  return targetDb.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.user_id', ${userId}, true)`);
    return fn(tx);
  });
}

export async function withGdprPurgeContext<T>(
  userId: string,
  fn: (tx: TenantTransaction) => Promise<T>,
  database?: AppDatabase,
): Promise<T> {
  assertValidUserId(userId);
  const targetDb = database ?? getDb();
  return targetDb.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.user_id', ${userId}, true)`);
    await tx.execute(sql`SELECT set_config('app.allow_gdpr_purge', 'true', true)`);
    return fn(tx);
  });
}

export class ExportBlockedError extends Error {
  readonly code = 'P0001';
  readonly apiCode = 'EXPORT_BLOCKED_UNVERIFIED_CLAIM' as const;

  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'ExportBlockedError';
  }
}

function extractPgCause(err: unknown): { message: string; code?: string } | null {
  if (typeof err !== 'object' || err === null) return null;
  const record = err as { message?: unknown; code?: unknown; cause?: unknown };
  if (typeof record.code === 'string' && typeof record.message === 'string') {
    return { message: record.message, code: record.code };
  }
  if (record.cause !== undefined && record.cause !== err) {
    return extractPgCause(record.cause);
  }
  if (typeof record.message === 'string') {
    return { message: record.message };
  }
  return null;
}

export async function assertDocumentExportable(
  tx: TenantExecutor,
  docId: string,
  requireCompiled = true,
): Promise<boolean> {
  assertValidDocumentId(docId);
  try {
    const result = await tx.execute<{ exportable: boolean }>(
      sql`SELECT assert_document_exportable(${docId}::uuid, ${requireCompiled}::boolean) AS exportable`,
    );
    return result.rows[0]?.exportable === true;
  } catch (err) {
    const pgCause = extractPgCause(err);
    if (
      pgCause &&
      (pgCause.code === 'P0001' || pgCause.message.includes('EXPORT_BLOCKED_UNVERIFIED_CLAIM'))
    ) {
      throw new ExportBlockedError(pgCause.message, err);
    }
    throw err;
  }
}
