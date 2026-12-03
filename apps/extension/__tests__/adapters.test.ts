import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { ashbyAdapter } from '../adapters/ashby';
import { greenhouseAdapter } from '../adapters/greenhouse';
import { leverAdapter } from '../adapters/lever';
import { personioAdapter } from '../adapters/personio';
import { recruiteeAdapter } from '../adapters/recruitee';
import { resolveAdapter } from '../adapters/registry';
import { smartrecruitersAdapter } from '../adapters/smartrecruiters';
import { workdayAdapter } from '../adapters/workday';
import type { AtsAdapter, ProfileBasics } from '../adapters/types';
import { attachFileToInput, buildPdfFile } from '../lib/file-upload';
import { planFill } from '../lib/filler';

const profile: ProfileBasics = {
  name: 'A. Candidate',
  email: 'candidate@example.com',
  phone: '+1 555 0100',
};

const fixtureRoot = join(import.meta.dirname, '../../../fixtures/ats');

const cases: Array<{ adapter: AtsAdapter; file: string }> = [
  { adapter: greenhouseAdapter, file: 'greenhouse.html' },
  { adapter: leverAdapter, file: 'lever.html' },
  { adapter: ashbyAdapter, file: 'ashby.html' },
  { adapter: workdayAdapter, file: 'workday-shadow.html' },
  { adapter: smartrecruitersAdapter, file: 'smartrecruiters.html' },
  { adapter: recruiteeAdapter, file: 'recruitee.html' },
  { adapter: personioAdapter, file: 'personio.html' },
];

function parseHtml(markup: string, url: string) {
  const dom = new JSDOM(markup, { url });
  return {
    document: dom.window.document,
    getComputedStyle: (node: Element) => dom.window.getComputedStyle(node),
  };
}

describe('ATS adapters', () => {
  it('resolves greenhouse before generic fallback', () => {
    expect(resolveAdapter('https://boards.greenhouse.io/acme/jobs/1').id).toBe('greenhouse');
    expect(resolveAdapter('https://example.com/apply').id).toBe('smart-aria-t2');
  });

  it.each(cases)('fills contact fields for $adapter.id', ({ adapter, file }) => {
    const html = readFileSync(join(fixtureRoot, file), 'utf8');
    const plan = planFill(html, adapter, profile, parseHtml);
    const filled = plan.filter((item) => item.action === 'set_value');
    expect(filled).toHaveLength(3);
    expect(new Set(filled.map((item) => item.value))).toEqual(
      new Set([profile.name, profile.email, profile.phone]),
    );
    const blocked = plan.filter((item) => item.action !== 'set_value');
    expect(blocked.length).toBeGreaterThan(0);
    const selectors = plan.map((item) => item.selector).join(' ');
    const submitHint = 'submit';
    expect(selectors.toLowerCase().includes(submitHint)).toBe(false);
  });

  it('injects pdf via DataTransfer without network', () => {
    const dom = new JSDOM('<input id="resume" type="file" />');
    const doc = dom.window.document as Document & {
      defaultView: { File: typeof File; DataTransfer: typeof DataTransfer } | null;
    };
    const bytes = new TextEncoder().encode('%PDF-1.4').buffer;
    const file = buildPdfFile(bytes, 'resume.pdf', dom.window.File);
    const ok = attachFileToInput(doc, '#resume', file);
    expect(ok).toBe(true);
    const input = doc.querySelector('#resume') as HTMLInputElement;
    expect(input.files?.item(0)?.name).toBe('resume.pdf');
  });
});