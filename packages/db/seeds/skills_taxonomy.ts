import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export type SkillSourceStandard = 'ESCO' | 'ONET' | 'CUSTOM';

export type SkillSeedRow = {
  canonicalName: string;
  sourceStandard: SkillSourceStandard;
  category: string;
  aliases: string[];
  externalUri: string | null;
};

export type SkillInsert = {
  text: string;
  values: readonly [string, SkillSourceStandard, string | null, string, string[]];
};

const INSERT_SQL =
  'INSERT INTO skills_taxonomy (canonical_name, source_standard, external_uri, category, aliases) VALUES ($1, $2, $3, $4, $5::text[]) ON CONFLICT (canonical_name) DO NOTHING';

const STANDARDS: ReadonlySet<string> = new Set(['ESCO', 'ONET', 'CUSTOM']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(row: Record<string, unknown>, key: string, index: number): string {
  const value = row[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Skill row ${index} ${key} must be a non-empty string`);
  }
  return value.trim();
}

function readStandard(row: Record<string, unknown>, index: number): SkillSourceStandard {
  const value = row['sourceStandard'];
  if (value === 'ESCO' || value === 'ONET' || value === 'CUSTOM') {
    return value;
  }
  throw new Error(`Skill row ${index} sourceStandard must be ESCO, ONET, or CUSTOM`);
}

function readAliases(row: Record<string, unknown>, index: number): string[] {
  const value = row['aliases'] ?? [];
  if (!Array.isArray(value)) {
    throw new Error(`Skill row ${index} aliases must be an array of strings`);
  }
  const aliases: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.trim() === '') {
      throw new Error(`Skill row ${index} aliases must be an array of strings`);
    }
    aliases.push(item);
  }
  return aliases;
}

function readExternalUri(row: Record<string, unknown>, index: number): string | null {
  const value = row['externalUri'];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Skill row ${index} externalUri must be a string or null`);
  }
  return value;
}

function parseSkillRow(row: unknown, index: number): SkillSeedRow {
  if (!isRecord(row)) {
    throw new Error(`Skill row ${index} must be an object`);
  }
  return {
    canonicalName: readString(row, 'canonicalName', index),
    sourceStandard: readStandard(row, index),
    category: readString(row, 'category', index),
    aliases: readAliases(row, index),
    externalUri: readExternalUri(row, index),
  };
}

export function parseSkillsSeed(json: unknown): SkillSeedRow[] {
  if (!Array.isArray(json)) {
    throw new Error('Skills seed JSON must be an array of skill rows');
  }
  return json.map((row, index) => parseSkillRow(row, index));
}

export function buildSkillInsert(row: SkillSeedRow): SkillInsert {
  if (!STANDARDS.has(row.sourceStandard)) {
    throw new Error(`Unsupported sourceStandard: ${row.sourceStandard}`);
  }
  return {
    text: INSERT_SQL,
    values: [row.canonicalName, row.sourceStandard, row.externalUri, row.category, row.aliases],
  };
}

function loadSample(): SkillSeedRow[] {
  const here = dirname(fileURLToPath(import.meta.url));
  const raw: unknown = JSON.parse(readFileSync(resolve(here, 'data/skills_sample.json'), 'utf8'));
  return parseSkillsSeed(raw);
}

async function insertRows(databaseUrl: string, statements: readonly SkillInsert[]): Promise<void> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    for (const statement of statements) {
      await client.query(statement.text, [...statement.values]);
    }
  } finally {
    await client.end();
  }
}

async function main(): Promise<void> {
  const rows = loadSample();
  if (process.argv.includes('--dry-run')) {
    console.log('SKILLS_DRY_RUN_OK');
    return;
  }
  const statements = rows.map((row) => buildSkillInsert(row));
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    console.error('DATABASE_URL is unset. Refusing to open a database connection for skills_taxonomy.');
    process.exitCode = 1;
    return;
  }
  await insertRows(databaseUrl, statements);
}

function isCliEntry(): boolean {
  const entry = process.argv[1] ?? '';
  return entry.endsWith('skills_taxonomy.ts') || entry.endsWith('skills_taxonomy.js');
}

function startCli(): void {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Skills seed failed';
    console.error(message);
    process.exitCode = 1;
  });
}

if (isCliEntry()) {
  startCli();
}
