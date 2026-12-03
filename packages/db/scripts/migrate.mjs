import console from 'node:console';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;

const HERE = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(HERE, '..', 'migrations');

function sha256Hex(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

async function listSqlMigrations() {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'));
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public._ja_schema_migrations (
      filename TEXT PRIMARY KEY,
      sha256 CHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function applyMigrationFile(client, filename) {
  const fullPath = join(MIGRATIONS_DIR, filename);
  const sqlText = await readFile(fullPath, 'utf8');
  const checksum = sha256Hex(sqlText);

  const existing = await client.query(
    'SELECT sha256 FROM public._ja_schema_migrations WHERE filename = $1',
    [filename],
  );
  if (existing.rows.length > 0) {
    if (existing.rows[0].sha256 !== checksum) {
      throw new Error(`Migration checksum mismatch for ${filename}`);
    }
    return false;
  }

  await client.query('BEGIN');
  try {
    await client.query(sqlText);
    await client.query(
      'INSERT INTO public._ja_schema_migrations (filename, sha256) VALUES ($1, $2)',
      [filename, checksum],
    );
    await client.query('COMMIT');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export async function runMigrations(connectionString) {
  if (!connectionString) {
    throw new Error('DATABASE_MIGRATION_URL (or DATABASE_URL) is required to run migrations.');
  }
  const files = await listSqlMigrations();
  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    let appliedCount = 0;
    for (const filename of files) {
      const applied = await applyMigrationFile(client, filename);
      if (applied) {
        appliedCount += 1;
        console.log(`[migrate] applied ${filename}`);
      } else {
        console.log(`[migrate] skipped ${filename} (already applied)`);
      }
    }
    return { total: files.length, applied: appliedCount };
  } finally {
    client.release();
    await pool.end();
  }
}

const isEntrypoint = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  const url = process.env['DATABASE_MIGRATION_URL'] ?? process.env['DATABASE_URL'];
  runMigrations(url)
    .then(({ total, applied }) => {
      console.log(`[migrate] complete (${applied} applied, ${total} total)`);
    })
    .catch((err) => {
      console.error('[migrate] failed:', err);
      process.exitCode = 1;
    });
}
