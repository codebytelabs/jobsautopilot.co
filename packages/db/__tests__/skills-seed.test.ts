import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildSkillInsert, parseSkillsSeed } from '../seeds/skills_taxonomy';

const HERE = dirname(fileURLToPath(import.meta.url));

function loadSample(): unknown {
  const raw = readFileSync(resolve(HERE, '../seeds/data/skills_sample.json'), 'utf8');
  return JSON.parse(raw) as unknown;
}

describe('parseSkillsSeed', () => {
  it('parses O*NET and ESCO rows with real canonical names', () => {
    const rows = parseSkillsSeed(loadSample());
    expect(rows.some((row) => row.sourceStandard === 'ONET' && row.canonicalName === 'Programming')).toBe(true);
    expect(rows.some((row) => row.sourceStandard === 'ESCO' && row.canonicalName === 'SQL')).toBe(true);
    expect(rows.some((row) => row.canonicalName === 'Python (computer programming)')).toBe(true);
    expect(rows.some((row) => row.aliases.includes('Project Management'))).toBe(true);
  });

  it('builds an idempotent insert and rejects a bad document', () => {
    const rows = parseSkillsSeed(loadSample());
    const first = rows[0];
    expect(first).toBeDefined();
    if (!first) {
      return;
    }
    const statement = buildSkillInsert(first);
    expect(statement.text).toContain('ON CONFLICT (canonical_name) DO NOTHING');
    expect(statement.text).toContain('INSERT INTO skills_taxonomy');
    expect(() => parseSkillsSeed({ canonicalName: 'SQL' })).toThrow(/array/);
  });
});
