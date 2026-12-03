import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { runMigrations } from '../scripts/migrate.mjs';
import {
  assertDocumentExportable,
  createDb,
  createPool,
  ExportBlockedError,
  withTenantContext,
} from '../src/index';

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(HERE, '..', 'migrations');
const LIVE_PG16_URL = process.env['LIVE_PG16_URL'];

const USER_A = '33333333-3333-4333-8333-333333333333';
const USER_B = '44444444-4444-4444-8444-444444444444';
const DOC_A = '55555555-5555-4555-8555-555555555555';
const JOB_1 = '66666666-6666-4666-8666-666666666666';

function readMigration(filename: string): string {
  return readFileSync(resolve(MIGRATIONS_DIR, filename), 'utf8');
}

function createExportGuardPool(mode: 'pass' | 'p0001'): {
  pool: pg.Pool;
  queries: Array<{ text: string; values: unknown[] }>;
} {
  const queries: Array<{ text: string; values: unknown[] }> = [];
  const pool = new pg.Pool({ connectionString: 'postgresql://stub:stub@localhost:5432/stub' });

  vi.spyOn(pool, 'connect').mockImplementation(async () => {
    const base = new pg.Client({ connectionString: 'postgresql://stub:stub@localhost:5432/stub' });
    const client: pg.PoolClient = Object.assign(base, { release: (): void => {} });
    vi.spyOn(client, 'query').mockImplementation((...args: unknown[]) => {
      const first = args[0];
      const text = typeof first === 'string' ? first : (first as pg.QueryConfig).text;
      const values = Array.isArray(args[1]) ? args[1] : [];
      queries.push({ text, values });

      if (text.includes('assert_document_exportable')) {
        if (mode === 'p0001') {
          const err = new Error('EXPORT_BLOCKED_UNVERIFIED_CLAIM: unverified claim') as Error & {
            code?: string;
          };
          err.code = 'P0001';
          return Promise.reject(err) as never;
        }
        return Promise.resolve({
          command: 'SELECT',
          rowCount: 1,
          oid: 0,
          fields: [],
          rows: [{ exportable: true }],
        }) as never;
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
  });

  return { pool, queries };
}

if (!LIVE_PG16_URL) {
  console.warn(
    '[WARN] LIVE_PG16_URL is unset — running offline export-guard client & SQL DDL checks; live PG16 export-guard tests skipped.',
  );
}

describe('Zero-Fabrication Export Guard (Offline Verification)', () => {
  it('enforces 2-arg assert_document_exportable(doc_id, require_compiled) and P0001 error code', () => {
    const guardSql = readMigration('0004_export_guard.sql');
    expect(guardSql).toMatch(
      /CREATE OR REPLACE FUNCTION assert_document_exportable\(\s*doc_id UUID,\s*require_compiled BOOLEAN DEFAULT TRUE\s*\)/,
    );
    expect(guardSql).toContain('SECURITY DEFINER');
    expect(guardSql).toContain('SET search_path = public, pg_temp');
    expect(guardSql).toContain('v_doc_user_id IS NULL OR v_doc_user_id <> current_app_user_id()');
    expect(guardSql).toContain('c.verified = FALSE');
    expect(guardSql).toContain("tn.status NOT IN ('confirmed', 'edited')");
    expect(guardSql).toContain("USING ERRCODE = 'P0001'");
    expect(guardSql).toContain('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
    expect(guardSql).toContain(
      'REVOKE ALL ON FUNCTION assert_document_exportable(UUID, BOOLEAN) FROM PUBLIC;',
    );
    expect(guardSql).toContain(
      'GRANT EXECUTE ON FUNCTION assert_document_exportable(UUID, BOOLEAN) TO ja_app, ja_worker;',
    );
  });

  it('enforces document immutability after submission unless app.allow_gdpr_purge is true', () => {
    const guardSql = readMigration('0004_export_guard.sql');
    const coreSql = readMigration('0002_core_tables.sql');
    expect(guardSql).toContain("current_setting('app.allow_gdpr_purge', true) = 'true'");
    expect(guardSql).toContain('IMMUTABLE_DOCUMENT');
    expect(guardSql).toContain('BEFORE UPDATE OR DELETE ON tailored_documents');
    expect(coreSql).toContain(
      'verified            BOOLEAN GENERATED ALWAYS AS (det_verified AND llm_verified) STORED',
    );
  });

  it('invokes assert_document_exportable inside tenant context and propagates P0001', async () => {
    const passHarness = createExportGuardPool('pass');
    const ok = await withTenantContext(
      USER_A,
      async (tx) => assertDocumentExportable(tx, DOC_A, false),
      createDb(passHarness.pool),
    );
    expect(ok).toBe(true);
    const guardCall = passHarness.queries.find((q) =>
      q.text.includes('assert_document_exportable'),
    );
    expect(guardCall?.values).toEqual([DOC_A, false]);

    const failHarness = createExportGuardPool('p0001');
    const caught = await withTenantContext(
      USER_A,
      async (tx) => assertDocumentExportable(tx, DOC_A, true),
      createDb(failHarness.pool),
    ).catch((err: unknown) => err);

    expect(caught).toBeInstanceOf(ExportBlockedError);
    expect((caught as ExportBlockedError).code).toBe('P0001');
    expect((caught as ExportBlockedError).message).toContain('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
  });
});

describe.runIf(Boolean(LIVE_PG16_URL))(
  'assert_document_exportable() Integration (Live PG16)',
  () => {
    let adminPool: pg.Pool;
    let appPool: pg.Pool;

    const NODE_CONFIRMED = '77777777-7777-4777-8777-777777777777';
    const NODE_EXTRACTED = '88888888-8888-4888-8888-888888888888';
    const NODE_REJECTED = '99999999-9999-4999-8999-999999999999';
    const NODE_USER_B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

    beforeAll(async () => {
      await runMigrations(LIVE_PG16_URL);
      adminPool = createPool(LIVE_PG16_URL);
      const parsed = new URL(LIVE_PG16_URL ?? '');
      parsed.username = 'ja_app';
      parsed.password = process.env['POSTGRES_APP_PASSWORD'] ?? 'ja_app_dev_password';
      appPool = createPool(parsed.toString());

      await adminPool.query(
        `INSERT INTO users (id, email, full_name) VALUES
        ($1, 'alice-exp@example.com', 'Alice'),
        ($2, 'bob-exp@example.com', 'Bob')
       ON CONFLICT (id) DO NOTHING`,
        [USER_A, USER_B],
      );
      await adminPool.query(
        `INSERT INTO jobs (id, canonical_key, source_type, source_job_id, company_name, title, apply_url, jd_raw_sanitized, jd_sha256)
       VALUES ($1, repeat('a', 64), 'user_paste', 'exp-guard-job', 'Acme', 'Engineer', 'https://example.com', 'Postgres TS', repeat('b', 64))
       ON CONFLICT (id) DO NOTHING`,
        [JOB_1],
      );
      await adminPool.query(
        `INSERT INTO truth_nodes (id, user_id, node_type, canonical_text, status, source) VALUES
        ($1, $5, 'achievement', 'Cut latency 30%', 'confirmed', 'resume_upload'),
        ($2, $5, 'skill', 'Unconfirmed skill', 'extracted', 'resume_upload'),
        ($3, $5, 'skill', 'Rejected skill', 'rejected', 'resume_upload'),
        ($4, $6, 'achievement', 'Other user fact', 'confirmed', 'resume_upload')
       ON CONFLICT (id) DO NOTHING`,
        [NODE_CONFIRMED, NODE_EXTRACTED, NODE_REJECTED, NODE_USER_B, USER_A, USER_B],
      );
      await adminPool.query(
        `INSERT INTO tailored_documents (id, user_id, job_id, kind, country_pack, pack_version, structured_content, ats_parse_score, country_lint_passed)
       VALUES ($1, $2, $3, 'resume', 'sg_apac', '2026.1', '{}'::jsonb, 98.00, true)
       ON CONFLICT (id) DO NOTHING`,
        [DOC_A, USER_A, JOB_1],
      );
    });

    afterAll(async () => {
      await adminPool.query('DELETE FROM tailored_documents WHERE id = $1', [DOC_A]);
      await adminPool.query('DELETE FROM jobs WHERE id = $1', [JOB_1]);
      await adminPool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [[USER_A, USER_B]]);
      await appPool.end();
      await adminPool.end();
    });

    it('blocks all 5 invalid states and passes when all cited nodes are confirmed/edited', async () => {
      const appDb = createDb(appPool);

      await expect(
        withTenantContext(USER_A, (tx) => assertDocumentExportable(tx, DOC_A, true), appDb),
      ).rejects.toThrow('EXPORT_BLOCKED_UNVERIFIED_CLAIM');

      for (const [det, llm, nodeId] of [
        [false, true, NODE_CONFIRMED],
        [true, true, NODE_EXTRACTED],
        [true, true, NODE_REJECTED],
        [true, true, NODE_USER_B],
      ] as const) {
        await adminPool.query('DELETE FROM resume_claims WHERE document_id = $1', [DOC_A]);
        await adminPool.query(
          `INSERT INTO resume_claims (user_id, document_id, section_key, claim_index, claim_text, truth_node_ids, det_verified, llm_verified)
         VALUES ($1, $2, 'experience', 0, 'Claim', ARRAY[$3]::uuid[], $4, $5)`,
          [USER_A, DOC_A, nodeId, det, llm],
        );
        await expect(
          withTenantContext(USER_A, (tx) => assertDocumentExportable(tx, DOC_A, true), appDb),
        ).rejects.toThrow('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
      }

      await adminPool.query('DELETE FROM resume_claims WHERE document_id = $1', [DOC_A]);
      await adminPool.query(
        `INSERT INTO resume_claims (user_id, document_id, section_key, claim_index, claim_text, truth_node_ids, det_verified, llm_verified)
       VALUES ($1, $2, 'experience', 0, 'Cut latency 30%', ARRAY[$3]::uuid[], true, true)`,
        [USER_A, DOC_A, NODE_CONFIRMED],
      );

      await expect(
        withTenantContext(USER_B, (tx) => assertDocumentExportable(tx, DOC_A, true), appDb),
      ).rejects.toThrow('EXPORT_BLOCKED_UNVERIFIED_CLAIM');

      const passed = await withTenantContext(
        USER_A,
        (tx) => assertDocumentExportable(tx, DOC_A, true),
        appDb,
      );
      expect(passed).toBe(true);
    });
  },
);
