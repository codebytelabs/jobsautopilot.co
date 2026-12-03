import { describe, expect, it } from 'vitest';
import { metadata as toolsMeta } from '../../src/app/(marketing)/tools/page';
import { metadata as visaMeta } from '../../src/app/(marketing)/tools/visa-checker/page';
import { metadata as ghostMeta } from '../../src/app/(marketing)/tools/ghost-check/page';
import { metadata as cvMeta } from '../../src/app/(marketing)/tools/cv-lint/page';
import { metadata as linkedinMeta } from '../../src/app/(marketing)/tools/linkedin-audit/page';

function titleString(meta: { title?: unknown } | undefined): string {
  const raw = meta?.title;
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && 'default' in raw && typeof raw.default === 'string') {
    return raw.default;
  }
  return '';
}

describe('public tool page titles', () => {
  it('exports metadata titles containing each tool name', () => {
    expect(titleString(toolsMeta)).toMatch(/tools/i);
    expect(titleString(visaMeta)).toMatch(/visa sponsor checker/i);
    expect(titleString(ghostMeta)).toMatch(/ghost/i);
    expect(titleString(cvMeta)).toMatch(/cv lint/i);
    expect(titleString(linkedinMeta)).toMatch(/profile audit|linkedin/i);
  });
});