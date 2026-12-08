import { randomBytes } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { generateDocxBuffer } from '@ja/core/server/docx';
import { AutopilotWorkspaceStateSchema } from '@ja/core/types';
import { buildTailoredDocxPayload } from '../../src/lib/cv/build-docx-payload';
import { extractResumeFromBytes } from '../../src/lib/cv/extract-resume-text';
import { parseCvFile } from '../../src/components/marketing/hero-cv-upload';
import { parseResumeTextToBaseCv, suggestLoopsFromBaseCv } from '../../src/lib/cv/parse-cv';
import { mergeLiveJobs } from '../../src/lib/autopilot/live-jobs';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';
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

  it('extracts text from DOCX archives containing headers, textboxes, and data-descriptor flags', async () => {
    const zipBuf = buildTestZip([
      {
        name: 'word/header1.xml',
        content: '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>Priya Nair · Staff Systems Engineer</w:t></w:r></w:p></w:hdr>',
      },
      {
        name: 'word/document.xml',
        content: '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><w:body><mc:AlternateContent><mc:Choice><w:txbxContent><w:p><w:r><w:t>• Built Go, TypeScript, Kafka, and PostgreSQL pipelines at 99.99% uptime.</w:t></w:r></w:p></w:txbxContent></mc:Choice><mc:Fallback><w:p><w:r><w:t>Duplicate fallback</w:t></w:r></w:p></mc:Fallback></mc:AlternateContent></w:body></w:document>',
      },
    ]);
    const extracted = await extractResumeFromBytes(zipBuf, 'priya_cv.docx');
    expect(extracted.ok).toBe(true);
    if (extracted.ok) {
      expect(extracted.text).toContain('Priya Nair');
      expect(extracted.text).toContain('Kafka');
      expect(extracted.text).not.toContain('Duplicate fallback');
    }
  });

  it('handles RTF resumes and returns explicit guidance on legacy .doc binaries', async () => {
    const rtf = Buffer.from('{\\rtf1\\ansi Vish Medara\\par Senior Backend Engineer with Python, PostgreSQL, Kubernetes.\\par}', 'utf8');
    const rtfRes = await extractResumeFromBytes(rtf, 'resume.docx');
    expect(rtfRes.ok).toBe(true);

    const oleDoc = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
    const docRes = await extractResumeFromBytes(oleDoc, 'legacy.doc');
    expect(docRes.ok).toBe(false);
    if (!docRes.ok) expect(docRes.code).toBe('LEGACY_DOC');
  });

  it('persists clean blank and uploaded workspaces through AutopilotWorkspaceStateSchema', async () => {
    expect(AutopilotWorkspaceStateSchema.safeParse(createCleanWorkspaceState()).success).toBe(true);
    const cv = parseResumeTextToBaseCv(
      'Priya Nair\nSenior Systems Engineer\n• Built distributed Go and TypeScript services.',
      'priya_cv.docx',
    );
    const loops = suggestLoopsFromBaseCv(cv);
    const populated = createCleanWorkspaceState(cv, loops);
    expect(AutopilotWorkspaceStateSchema.safeParse(populated).success).toBe(true);
  });

  it('parses oversized (>4.4 MB) DOCX files on-device without hitting server upload limits', async () => {
    const bigMedia = randomBytes(Math.floor(4.8 * 1024 * 1024));
    const zipBuf = buildTestZip([
      { name: 'word/media/large_photo.bin', content: bigMedia },
      {
        name: 'word/document.xml',
        content: '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Vishnu Medara</w:t></w:r></w:p><w:p><w:r><w:t>Staff Systems Engineer · Go · TypeScript · PostgreSQL</w:t></w:r></w:p><w:p><w:r><w:t>• Designed zero-downtime cloud pipelines across 12 regions.</w:t></w:r></w:p></w:body></w:document>',
      },
    ]);
    expect(zipBuf.byteLength).toBeGreaterThan(4.5 * 1024 * 1024);
    const ab = zipBuf.buffer.slice(zipBuf.byteOffset, zipBuf.byteOffset + zipBuf.byteLength);
    const fakeFile = {
      name: 'large_cv.docx',
      size: zipBuf.byteLength,
      arrayBuffer: async () => ab,
    } as unknown as File;
    const res = await parseCvFile(fakeFile);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.baseCv.skills).toContain('Go');
      expect(res.baseCv.skills).toContain('TypeScript');
    }
  });
});

function buildTestZip(entries: Array<{ name: string; content: string | Buffer }>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = Buffer.isBuffer(entry.content) ? entry.content : Buffer.from(entry.content, 'utf8');
    const comp = deflateRawSync(raw);
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x08, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(0, 18); // Data-descriptor: 0 in local header!
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);
    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x08, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    locals.push(local, comp);
    centrals.push(central);
    offset += local.length + comp.length;
  }
  const cdBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cdBuf, eocd]);
}
