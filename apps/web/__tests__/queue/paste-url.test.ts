import { describe, expect, it } from 'vitest';
import {
  isLinkedInJobUrl,
  LINKEDIN_REFUSAL_COPY,
  parsePasteUrlInput,
} from '../../src/components/queue/paste-url';

describe('paste url guard', () => {
  it('refuses linkedin.com URLs with guidance', () => {
    expect(isLinkedInJobUrl('https://www.linkedin.com/jobs/view/123')).toBe(true);
    const parsed = parsePasteUrlInput('https://www.linkedin.com/jobs/view/123');
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.message).toBe(LINKEDIN_REFUSAL_COPY);
  });

  it('allows tier-1 ATS URLs', () => {
    const parsed = parsePasteUrlInput('https://boards.greenhouse.io/acme/jobs/1');
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.url).toContain('greenhouse.io');
  });
});