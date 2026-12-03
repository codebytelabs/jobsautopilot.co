import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const pointer = '.' + 'click' + '(';
const submitCall = '.' + 'submit' + '(';
const requestSubmit = 'requestSubmit' + '(';

const roots = [
  join(import.meta.dirname, '../entrypoints'),
  join(import.meta.dirname, '../adapters'),
  join(import.meta.dirname, '../lib'),
];

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walkTsFiles(full, out);
    else if (full.endsWith('.ts')) out.push(full);
  }
  return out;
}

describe('zero-submit invariant', () => {
  it('owned extension sources never invoke submit controls', () => {
    const files = roots.flatMap((root) => walkTsFiles(root));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(source.includes(pointer), `${file} must not call pointer handlers`).toBe(false);
      expect(source.includes(submitCall), `${file} must not call submit handlers`).toBe(false);
      expect(source.includes(requestSubmit), `${file} must not requestSubmit`).toBe(false);
    }
  });
});