import { describe, expect, it } from 'vitest';
import { generateDocxBuffer } from '@ja/core/server/docx';
import { buildTailoredDocxPayload } from '../../src/lib/cv/build-docx-payload';
import { parseResumeTextToBaseCv, suggestLoopsFromBaseCv } from '../../src/lib/cv/parse-cv';
import { mergeLiveJobs } from '../../src/lib/autopilot/live-jobs';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';
import { buildDto, inferCountry, inferVisaFriendly, isRelevantRole, stripHtml } from '../../src/lib/jobs/live-normalize';
import { parseAllowedAtsUrl } from '../../src/lib/jobs/import-url';

describe('live jobs normalization & loop merging', () => {
  it('filters non-engineering roles and normalizes skills/countries cleanly', () => {
    expect(isRelevantRole('Staff Backend Engineer')).toBe(true);
    expect(isRelevantRole('Account Executive, Enterprise Sales')).toBe(false);
    expect(inferCountry('London, United Kingdom')).toBe('UK');
    expect(inferVisaFriendly('Visa sponsorship available for qualified engineers.')).toBe(true);
    expect(inferVisaFriendly('We are unable to sponsor work visas.')).toBe(false);
    expect(stripHtml('<p>Go &amp; <strong>Kubernetes</strong></p>')).toBe('Go & Kubernetes');
  });

  it('merges live ATS DTOs into workspace above sample roles', () => {
    const dto = buildDto({
      provider: 'Greenhouse',
      company: 'Stripe',
      externalId: '99123',
      title: 'Senior Backend Infrastructure Engineer',
      location: 'San Francisco, US',
      url: 'https://stripe.com/jobs/search?gh_jid=99123',
      text: 'Build Go Kafka Kubernetes distributed systems and PostgreSQL clusters.',
      postedAt: new Date().toISOString(),
      workplaceHint: 'hybrid',
      now: Date.now(),
    });
    expect(dto).not.toBeNull();
    const merged = mergeLiveJobs(INITIAL_AUTOPILOT_STATE, dto ? [dto] : []);
    expect(merged.jobs[0]?.id).toBe('live-greenhouse-stripe-99123');
    expect(merged.jobs[0]?.matchScore).toBeGreaterThanOrEqual(62);
  });

  it('validates allowed public ATS job URLs and rejects private/other hosts', () => {
    expect(parseAllowedAtsUrl('https://boards.greenhouse.io/stripe/jobs/8138044')).toEqual({
      provider: 'Greenhouse',
      slug: 'stripe',
      jobId: '8138044',
    });
    expect(parseAllowedAtsUrl('https://jobs.lever.co/palantir/abc-123')).toEqual({
      provider: 'Lever',
      slug: 'palantir',
      jobId: 'abc-123',
    });
    expect(parseAllowedAtsUrl('http://127.0.0.1:8080/admin')).toBeNull();
    expect(parseAllowedAtsUrl('https://www.linkedin.com/jobs/view/123')).toBeNull();
  });
});

describe('resume parser & real docx export', () => {
  it('extracts headline, skills, bullets, and suggested loops from raw CV text', () => {
    const raw = [
      'Jordan Lee',
      'Senior Backend & AI Platform Engineer',
      'London, UK · Remote',
      'Experience',
      'Staff Engineer - CloudCore (2022 - Present)',
      '• Built Go and Kafka event pipelines processing 50k msg/s on Kubernetes.',
      '• Designed Python RAG search and LLM Evals over PostgreSQL pgvector.',
      'Education: M.S. Computer Science, Imperial College London',
    ].join('\n');
    const cv = parseResumeTextToBaseCv(raw, 'jordan_lee_cv.pdf');
    expect(cv.fullName).toBe('Jordan Lee');
    expect(cv.skills).toContain('Go');
    expect(cv.skills).toContain('RAG');
    expect(cv.experiences[0]?.bullets.length).toBeGreaterThan(0);
    const loops = suggestLoopsFromBaseCv(cv);
    expect(loops.length).toBe(2);
  });

  it('compiles a valid DOCX binary buffer from a tailored application packet', async () => {
    const app = INITIAL_AUTOPILOT_STATE.applications[0]!;
    const payload = buildTailoredDocxPayload(app, INITIAL_AUTOPILOT_STATE.baseCv);
    const buf = await generateDocxBuffer(payload);
    expect(buf.byteLength).toBeGreaterThan(2000);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});
