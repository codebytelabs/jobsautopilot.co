import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { runMigrations } from '../scripts/migrate.mjs';
import { createDb, createPool, users, withGdprPurgeContext, withTenantContext } from '../src/index';

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(HERE, '..', 'migrations');
const LIVE_PG16_URL = process.env['LIVE_PG16_URL'];

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';

interface RecordedQuery {
  text: string;
  values: unknown[];
}

function readMigration(filename: string): string {
  return readFileSync(resolve(MIGRATIONS_DIR, filename), 'utf8');
}

function createRecordingPool(shouldFailUserQuery = false): {
  pool: pg.Pool;
  queries: RecordedQuery[];
  getReleaseCount: () => number;
} {
  const queries: RecordedQuery[] = [];
  let releaseCount = 0;
  const pool = new pg.Pool({ connectionString: 'postgresql://stub:stub@localhost:5432/stub' });

  const makeClient = (): pg.PoolClient => {
    const base = new pg.Client({ connectionString: 'postgresql://stub:stub@localhost:5432/stub' });
    const client: pg.PoolClient = Object.assign(base, {
      release: (): void => {
        releaseCount += 1;
      },
    });
    vi.spyOn(client, 'query').mockImplementation((...args: unknown[]) => {
      const first = args[0];
      const second = Array.isArray(args[1]) ? args[1] : [];
      const text = typeof first === 'string' ? first : (first as pg.QueryConfig).text;
      const values =
        typeof first === 'object' &&
        first !== null &&
        Array.isArray((first as pg.QueryConfig).values)
          ? ((first as pg.QueryConfig).values ?? [])
          : second;
      queries.push({ text, values });
      if (shouldFailUserQuery && text.includes('SELECT 1')) {
        return Promise.reject(new Error('boom_inside_tx')) as never;
      }
      return Promise.resolve({
        command: 'SELECT',
        rowCount: 0,
        oid: 0,
        fields: [],
        rows: [],
      }) as never;
    });
    return client;
  };

  vi.spyOn(pool, 'connect').mockImplementation(async () => makeClient());
  return { pool, queries, getReleaseCount: () => releaseCount };
}

if (!LIVE_PG16_URL) {
  console.warn(
    '[WARN] LIVE_PG16_URL is unset — running offline RLS pool-double and SQL AST/policy verification; live PG16 RLS tests skipped.',
  );
}

describe('RLS & Tenant Transaction Context (Offline Verification)', () => {
  it('scopes app.user_id with set_config(..., true) and commits on success', async () => {
    const { pool, queries, getReleaseCount } = createRecordingPool();
    const db = createDb(pool);

    const out = await withTenantContext(USER_A, async (tx) => {
      await tx.execute(sql`SELECT 1 AS ok`);
      return 'ok';
    }, db);

    expect(out).toBe('ok');
    expect(getReleaseCount()).toBe(1);
    expect(queries.map((q) => q.text.toLowerCase())).toEqual([
      'begin',
      "select set_config('app.user_id', $1, true)",
      'select 1 as ok',
      'commit',
    ]);
    expect(queries[1]?.values).toEqual([USER_A]);
  });

  it('rolls back and releases client when tenant callback throws', async () => {
    const { pool, queries, getReleaseCount } = createRecordingPool(true);
    const db = createDb(pool);

    const err = await withTenantContext(USER_A, async (tx) => tx.execute(sql`SELECT 1`), db).catch(
      (caught: unknown) => caught,
    );

    expect(err).toBeInstanceOf(Error);
    expect((err as { cause?: Error }).cause?.message).toBe('boom_inside_tx');
    expect(getReleaseCount()).toBe(1);
    expect(queries.at(-1)?.text.toLowerCase()).toBe('rollback');

    const directPool = createRecordingPool(false);
    await expect(
      withTenantContext(USER_A, async () => { throw new Error('direct_callback_error'); }, createDb(directPool.pool)),
    ).rejects.toThrow('direct_callback_error');
    expect(directPool.getReleaseCount()).toBe(1);
    expect(directPool.queries.at(-1)?.text.toLowerCase()).toBe('rollback');
  });

  it('rejects non-UUID userId before acquiring a pooled connection', async () => {
    const { pool, getReleaseCount } = createRecordingPool();
    const connectSpy = vi.spyOn(pool, 'connect');
    const db = createDb(pool);

    await expect(withTenantContext("'; DROP TABLE users; --", async () => 'nope', db)).rejects.toThrow(
      'Invalid tenant userId UUID',
    );
    expect(connectSpy).not.toHaveBeenCalled();
    expect(getReleaseCount()).toBe(0);
  });

  it('sets both app.user_id and app.allow_gdpr_purge locally in withGdprPurgeContext', async () => {
    const { pool, queries, getReleaseCount } = createRecordingPool();
    const db = createDb(pool);

    await withGdprPurgeContext(USER_B, async (tx) => {
      await tx.execute(sql`DELETE FROM users WHERE id = ${USER_B}::uuid`);
    }, db);

    expect(getReleaseCount()).toBe(1);
    expect(queries[1]?.text).toBe("SELECT set_config('app.user_id', $1, true)");
    expect(queries[1]?.values).toEqual([USER_B]);
    expect(queries[2]?.text).toBe("SELECT set_config('app.allow_gdpr_purge', 'true', true)");
    expect(queries.at(-1)?.text.toLowerCase()).toBe('commit');
  });

  it('verifies 0000_roles.sql keeps app/worker/auth roles NOBYPASSRLS and revokes public CREATE', () => {
    const rolesSql = readMigration('0000_roles.sql');
    expect(rolesSql).toMatch(/CREATE ROLE ja_app LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;/);
    expect(rolesSql).toMatch(/CREATE ROLE ja_worker LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;/);
    expect(rolesSql).toMatch(/CREATE ROLE ja_auth_webhook LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;/);
    expect(rolesSql).toMatch(/CREATE ROLE ja_analytics NOLOGIN BYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;/);
    expect(rolesSql).toMatch(/REVOKE CREATE ON SCHEMA public FROM PUBLIC;/);
  });

  it('verifies 0003_rls_policies.sql enables + forces RLS on all 27 sensitive tables and enforces k>=5 privacy', () => {
    const rlsSql = readMigration('0003_rls_policies.sql');
    const sensitiveTables = [
      'users', 'sessions', 'accounts', 'passkeys', 'extension_pair_codes', 'profiles',
      'truth_nodes', 'truth_evidence', 'user_preferences', 'consents', 'job_scores',
      'tailored_documents', 'resume_claims', 'applications', 'application_events',
      'inbound_emails', 'relay_sessions', 'entitlements', 'purchases',
      'coach_access_grants', 'orgs', 'org_cohorts', 'org_members', 'org_seats',
      'llm_calls', 'audit_log', 'org_cohort_metrics_snapshots',
    ];

    for (const table of sensitiveTables) {
      expect(rlsSql).toMatch(new RegExp(`ALTER TABLE ${table}\\s+ENABLE ROW LEVEL SECURITY;`));
      expect(rlsSql).toMatch(new RegExp(`ALTER TABLE ${table}\\s+FORCE ROW LEVEL SECURITY;`));
    }
    expect(rlsSql).toContain('REVOKE UPDATE, DELETE ON audit_log FROM ja_app, ja_worker;');
    expect(rlsSql).toContain('HAVING COUNT(DISTINCT os.redeemed_user_id) >= 5;');
    expect(rlsSql).toMatch(/FILTER \(WHERE a\.status <> 'approved'\) < 5 THEN NULL/);
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION resolve_user_id_by_inbound_token');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION resolve_user_by_stripe_customer');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION consume_relay_session');
  });

  it('verifies 0005_profile_loops.sql enables + forces RLS on profile_loops', () => {
    const loopsSql = readMigration('0005_profile_loops.sql');
    expect(loopsSql).toContain('ALTER TABLE profile_loops ENABLE ROW LEVEL SECURITY;');
    expect(loopsSql).toContain('ALTER TABLE profile_loops FORCE ROW LEVEL SECURITY;');
    expect(loopsSql).toContain('CREATE POLICY p_profile_loops_owner');
    expect(loopsSql).toContain('TO ja_app, ja_worker');
    expect(loopsSql).toContain('USING (user_id = current_app_user_id())');
    expect(loopsSql).toContain('WITH CHECK (user_id = current_app_user_id())');
    expect(loopsSql).toContain('GRANT SELECT, INSERT, UPDATE, DELETE ON profile_loops TO ja_app, ja_worker;');
  });
});

describe.runIf(Boolean(LIVE_PG16_URL))('RLS Cross-Tenant Isolation (Live PG16)', () => {
  let adminPool: pg.Pool;
  let appPool: pg.Pool;

  beforeAll(async () => {
    await runMigrations(LIVE_PG16_URL);
    adminPool = createPool(LIVE_PG16_URL);
    const parsed = new URL(LIVE_PG16_URL ?? '');
    parsed.username = 'ja_app';
    parsed.password = process.env['POSTGRES_APP_PASSWORD'] ?? 'ja_app_dev_password';
    appPool = createPool(parsed.toString());

    await adminPool.query(
      `INSERT INTO users (id, email, full_name) VALUES
        ($1, 'alice-rls@example.com', 'Alice'),
        ($2, 'bob-rls@example.com', 'Bob')
       ON CONFLICT (id) DO NOTHING`,
      [USER_A, USER_B],
    );
  });

  afterAll(async () => {
    await adminPool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [[USER_A, USER_B]]);
    await appPool.end();
    await adminPool.end();
  });

  it('returns 0 rows across tenant boundary and when app.user_id is unset', async () => {
    const appDb = createDb(appPool);
    const unsetRes = await appDb.select({ id: users.id }).from(users);
    expect(unsetRes).toHaveLength(0);

    const aliceRows = await withTenantContext(
      USER_A,
      async (tx) => tx.select({ id: users.id }).from(users),
      appDb,
    );
    expect(aliceRows.map((r) => r.id)).toEqual([USER_A]);
  });
});
