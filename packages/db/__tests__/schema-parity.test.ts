import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTableColumns, getTableName } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import drizzleConfig from '../drizzle.config';
import { runMigrations } from '../scripts/migrate.mjs';
import { schema, users } from '../src/index';

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(HERE, '..', 'migrations');

function readMigration(filename: string): string {
  return readFileSync(resolve(MIGRATIONS_DIR, filename), 'utf8');
}

function extractSqlColumnsByTable(coreSql: string): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();
  const skipKeywords = new Set(['UNIQUE', 'PRIMARY', 'CHECK', 'FOREIGN', 'CONSTRAINT']);
  for (const match of coreSql.matchAll(
    /CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+) \(\n([\s\S]*?)\n\);/g,
  )) {
    const tableName = match[1] ?? '';
    const body = match[2] ?? '';
    const cols = result.get(tableName) ?? new Set<string>();
    for (const rawLine of body.split('\n')) {
      const firstToken = rawLine.trim().split(/\s+/)[0] ?? '';
      if (
        !firstToken ||
        rawLine.startsWith('        ') ||
        skipKeywords.has(firstToken.toUpperCase())
      ) {
        continue;
      }
      if (/^[a-z][a-z0-9_]*$/.test(firstToken)) {
        cols.add(firstToken);
      }
    }
    result.set(tableName, cols);
  }
  for (const match of coreSql.matchAll(/ALTER TABLE ([a-z_]+)\n([\s\S]*?);/g)) {
    const tableName = match[1] ?? '';
    const cols = result.get(tableName);
    if (!cols) continue;
    for (const addMatch of (match[2] ?? '').matchAll(/ADD COLUMN (?:IF NOT EXISTS )?([a-z_]+)/g)) {
      if (addMatch[1]) cols.add(addMatch[1]);
    }
  }
  return result;
}

describe('Schema Parity, Extensions & Migration Tooling', () => {
  it('verifies 0001_extensions.sql enables pg_textsearch without banned engines', () => {
    const extSql = readMigration('0001_extensions.sql');
    expect(extSql).toContain('CREATE EXTENSION IF NOT EXISTS pgcrypto;');
    expect(extSql).toContain('CREATE EXTENSION IF NOT EXISTS citext;');
    expect(extSql).toContain('CREATE EXTENSION IF NOT EXISTS vector;');
    expect(extSql).toContain('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    expect(extSql).toContain('CREATE EXTENSION IF NOT EXISTS pg_textsearch;');
    expect(extSql).not.toMatch(/\b(paradedb|pg_search)\b/i);
  });

  it('verifies 0002_core_tables.sql + 0005_profile_loops.sql + 0006_entitlement_usage.sql & Drizzle schema parity across all 40 tables and columns', () => {
    const coreSql = `${readMigration('0002_core_tables.sql')}\n${readMigration('0005_profile_loops.sql')}\n${readMigration('0006_entitlement_usage.sql')}`;
    const sqlTables = Array.from(
      coreSql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+) \(/g),
      (m) => m[1] ?? '',
    );
    expect(sqlTables).toHaveLength(40);

    const drizzleTables = Object.values(schema).filter(
      (v): v is typeof users =>
        typeof v === 'object' && v !== null && Symbol.for('drizzle:Name') in v,
    );
    expect(new Set(drizzleTables.map((t) => getTableName(t)))).toEqual(new Set(sqlTables));

    const sqlColumnsByTable = extractSqlColumnsByTable(coreSql);
    for (const table of drizzleTables) {
      const tableName = getTableName(table);
      const ormCols = new Set(Object.values(getTableColumns(table)).map((col) => col.name));
      expect(ormCols, `Column mismatch for table ${tableName}`).toEqual(
        sqlColumnsByTable.get(tableName),
      );
    }

    expect(coreSql).toContain('CREATE INDEX idx_jobs_canonical_key ON jobs (canonical_key);');
    expect(coreSql).not.toMatch(/canonical_key\s+CHAR\(64\)[^,\n]*UNIQUE/i);
  });

  it('validates drizzle.config.ts and migration runner preconditions', async () => {
    expect(drizzleConfig.dialect).toBe('postgresql');
    expect(drizzleConfig.schema).toBe('./src/schema/index.ts');
    expect(drizzleConfig.out).toBe('./migrations');
    await expect(runMigrations(undefined)).rejects.toThrow(
      'DATABASE_MIGRATION_URL (or DATABASE_URL) is required',
    );
  });
});
