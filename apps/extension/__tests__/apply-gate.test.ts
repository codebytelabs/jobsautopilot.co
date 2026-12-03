import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copyKit, humanMustSubmit } from '../src/apply-gate';

describe('human submit gate', () => {
  it('copies a kit and never invokes a pointer on a control', () => {
    expect(humanMustSubmit()).toBe(true);
    expect(copyKit({ role: 'Backend engineer' })).toContain('Backend engineer');
    const source = readFileSync(new URL('../src/apply-gate.ts', import.meta.url), 'utf8');
    const pointer = '.' + 'click' + '(';
    expect(source.includes(pointer)).toBe(false);
  });
});
