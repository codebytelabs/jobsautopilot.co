import { describe, expect, it, beforeEach } from 'vitest';
import { POST as visaPost } from '../../src/app/api/public/tools/visa-search/route';
import { POST as ghostPost } from '../../src/app/api/public/tools/ghost-check/route';
import { POST as cvPost } from '../../src/app/api/public/tools/cv-lint/route';
import { POST as linkedinPost } from '../../src/app/api/public/tools/linkedin-audit/route';
import { resetPublicRateLimits } from '../../src/app/api/public/tools/rate-limit';

function jsonRequest(url: string, body: unknown, ip = '203.0.113.10'): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

describe('public tools API', () => {
  beforeEach(() => {
    resetPublicRateLimits();
  });

  it('visa search returns sanctioned employer distinctly and COMPASS explainer for SG', async () => {
    const sanctioned = await visaPost(jsonRequest('http://localhost/api/public/tools/visa-search', { q: 'Dustbowl' }));
    expect(sanctioned.status).toBe(200);
    const sanctionedBody = (await sanctioned.json()) as { matches: { status: string }[] };
    expect(sanctionedBody.matches[0]?.status).toBe('sanctioned_employer');

    const compass = await visaPost(
      jsonRequest('http://localhost/api/public/tools/visa-search', { q: 'North', country: 'SG' }),
    );
    const compassBody = (await compass.json()) as { compass_explainer: string | null };
    expect(compassBody.compass_explainer).toContain('COMPASS');
  });

  it('returns 429 when visa search exceeds 30 requests per minute', async () => {
    const ip = '198.51.100.44';
    let lastStatus = 200;
    for (let i = 0; i < 31; i += 1) {
      const res = await visaPost(jsonRequest('http://localhost/api/public/tools/visa-search', { q: 'North' }, ip));
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('ghost check uses deterministic signals without employer shaming', async () => {
    const text =
      'Join our talent pool. Apply now by emailing your resume. Flexible team with future opportunities.';
    const res = await ghostPost(jsonRequest('http://localhost/api/public/tools/ghost-check', { text }));
    const body = (await res.json()) as { risk: string; signals: string[] };
    expect(['low', 'medium', 'high']).toContain(body.risk);
    expect(body.signals.join(' ')).not.toMatch(/dustbowl|northbridge/i);
    expect(body.signals.some((line) => /evergreen|company|apply/i.test(line))).toBe(true);
  });

  it('cv lint flags US photo field and returns a score', async () => {
    const res = await cvPost(
      jsonRequest('http://localhost/api/public/tools/cv-lint', { country: 'us', photo: 'headshot.jpg' }),
    );
    const body = (await res.json()) as { score: number; errors: { message: string }[] };
    expect(body.score).toBeLessThan(100);
    expect(body.errors.some((err) => /photo/i.test(err.message))).toBe(true);
  });

  it('linkedin audit scores pasted text with fourteen criteria', async () => {
    const sample = [
      'Experience',
      'Education at University',
      'Skills: TypeScript',
      'Present role',
      'Grew revenue 25% and 10k users',
      'Certifications',
      'Languages: English',
      'Volunteer work',
      'Projects',
      'https://linkedin.com/in/example',
      'Summary about leadership across 4000 character detail',
      'Recommendations',
      'No placeholder',
    ].join('\n');
    const padded = `${sample}\n${'detail '.repeat(80)}`;
    const res = await linkedinPost(jsonRequest('http://localhost/api/public/tools/linkedin-audit', { text: padded }));
    const body = (await res.json()) as { max_score: number; score: number; scraping: boolean };
    expect(body.max_score).toBe(14);
    expect(body.score).toBeGreaterThan(0);
    expect(body.scraping).toBe(false);
  });
});