// @vitest-environment node
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { unpackDocxBytes } from '@ja/core/cv-extract';
import { generateDocxBuffer } from '@ja/core/server/docx';
import { buildCanonicalCvDocument } from '@ja/core/tailoring';
import type { BaseCvProfile, CvProfileV2 } from '@ja/core/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as parseCvPost } from '../src/app/api/public/cv/parse/route';
import { POST as exportDocxPost } from '../src/app/api/public/export-docx/route';
import { POST as exportPdfPost } from '../src/app/api/public/export-pdf/route';
import { POST as runCyclePost } from '../src/app/api/v1/autopilot/run-cycle/route';
import { PUT as statePut } from '../src/app/api/v1/autopilot/state/route';
import { POST as exportSourcePost } from '../src/app/api/v1/export/source/route';
import { signInternalEngineJwt } from '../src/lib/auth/jwt';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import { assertAutopilotEligible } from '../src/lib/billing/entitlement-service';
import { createEntitlementStore, resetBillingStoreForTests } from '../src/lib/billing/entitlements';
import { parseResumeTextToBaseCv } from '../src/lib/cv/parse-cv';

const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);
const USER_ID = '77777777-7777-4777-8777-777777777777';

interface ParseApiBody {
  readonly ok: boolean;
  readonly parser: string;
  readonly baseCv: BaseCvProfile;
  readonly v2: CvProfileV2;
}

function makeZipBytes(entries: ReadonlyArray<readonly [string, string]>): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const nb = Buffer.from(name, 'utf8');
    const raw = Buffer.from(content, 'utf8');
    const comp = deflateRawSync(raw);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(8, 8);
    l.writeUInt32LE(comp.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(nb.length, 26);
    locals.push(l, nb, comp);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(offset, 42);
    centrals.push(c, nb);
    offset += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, cd, eocd]));
}

function xmlPara(text: string, isBullet = false): string {
  const numPr = isBullet ? '<w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr>' : '';
  return `<w:p>${numPr}<w:r><w:t>${text}</w:t></w:r></w:p>`;
}

function buildSyntheticDbaDocx(): Uint8Array {
  const roles: ReadonlyArray<readonly [string, string, string, number]> = [
    ['2021-04 - Current', 'Lead Database Infrastructure Engineer', 'Helios Financial | Singapore', 10],
    ['2018-10 - 2021-03', 'Senior Database Administrator', 'Northstar Systems | Singapore', 8],
    ['2016-05 - 2018-09', 'Database Engineer', 'Apex Cloud | Bengaluru', 7],
    ['2014-01 - 2016-04', 'MSSQL &amp; Oracle DBA', 'Verve Tech | Hyderabad', 7],
    ['2011-08 - 2013-12', 'Systems &amp; Database Specialist', 'Summit Infra | Chennai', 6],
    ['2009-07 - 2011-07', 'Junior Database Analyst', 'Orion Labs | Pune', 6],
  ];
  const roleRows = roles.map(([period, title, comp, count], idx) => {
    const bullets = Array.from({ length: count }, (_, b) =>
      xmlPara(b === 0 && idx === 0
        ? 'Led database vendor evaluation activities and automated Azure SQL failover across 400 production clusters.'
        : `Delivered role ${idx + 1} milestone ${b + 1} improving MSSQL, Oracle, and Sybase ASE availability by ${20 + b}%.`, true)).join('');
    return `<w:tr><w:tc>${xmlPara(period)}</w:tc><w:tc>${xmlPara(title)}${xmlPara(comp)}${bullets}</w:tc></w:tr>`;
  }).join('');
  const sidebar = [
    xmlPara('Contact'), xmlPara('Singapore'), xmlPara('+65-9000-1122'),
    '<w:p><w:hyperlink r:id="rId1"><w:r><w:t>arjun.mehta@example.com</w:t></w:r></w:hyperlink></w:p>',
    '<w:p><w:hyperlink r:id="rId2"><w:r><w:t>LinkedIn</w:t></w:r></w:hyperlink></w:p>',
    xmlPara('Skills'), xmlPara('Databases: Azure SQL DB, MSSQL, Oracle, Sybase ASE, PostgreSQL'), xmlPara('Automation: PowerShell, Azure CLI, NetBackup, CommVault, Linux'),
    xmlPara('Languages'), xmlPara('English (Fluent)'), xmlPara('Hindi (Native)'), xmlPara('Tamil (Native)'), xmlPara('Telugu (Conversational)'), xmlPara('Mandarin (Basic)'),
  ].join('');
  const main = [
    xmlPara('Summary'), xmlPara('Principal DBA with 15+ years managing mission-critical MSSQL, Oracle, Sybase ASE, and Azure SQL estates.'),
    xmlPara('Work History'), `<w:tbl>${roleRows}</w:tbl>`,
    xmlPara('Education'), xmlPara('Bachelor of Engineering | National Technical University | 2005 - 2009'),
    xmlPara('Certifications'),
    xmlPara('Microsoft Certified Azure Database Administrator | Microsoft | 2023'), xmlPara('Helios Gold Engineering Excellence | Helios Financial | 2022'),
    xmlPara('AWS Certified Database Specialty | Amazon Web Services | 2021'), xmlPara('Oracle Certified Professional DBA | Oracle | 2018'),
  ].join('');
  const banner = `${xmlPara('Arjun Mehta')}${xmlPara('Senior Database Infrastructure Engineer')}`;
  const docXml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${banner}<w:tbl><w:tr><w:tc>${sidebar}</w:tc><w:tc>${main}</w:tc></w:tr></w:tbl></w:body></w:document>`;
  const relsXml = '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="mailto:arjun.mehta@example.com" TargetMode="External"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://linkedin.com/in/arjun-mehta-dba" TargetMode="External"/></Relationships>';
  return makeZipBytes([['word/document.xml', docXml], ['word/_rels/document.xml.rels', relsXml]]);
}

function authHeaders(userId = USER_ID): HeadersInit {
  return { 'content-type': 'application/json', authorization: `Bearer ${signInternalEngineJwt(userId, 'req-v8-e2e')}` };
}

function buildLoopState(activeFlags: boolean[], masterAutopilotEnabled: boolean) {
  const base = createCleanWorkspaceState(INITIAL_AUTOPILOT_STATE.baseCv, []);
  const loops = activeFlags.map((isActive, idx) => ({ ...INITIAL_AUTOPILOT_STATE.loops[0]!, id: `v8-loop-${idx + 1}`, name: `Role Profile ${idx + 1}`, isActive }));
  return { ...base, loops, settings: { ...base.settings, masterAutopilotEnabled } };
}

const SAMPLE_FINANCE_CV = `Maya Chen\nInvestment Banking Associate\nNew York, NY\nmaya.chen@finance-example.com | +1-212-555-0148\nSummary\nInvestment banking analyst executing cross-border M&A and DCF valuation models.\nSkills\nValuation: DCF Valuation, LBO Modeling, M&A Advisory, Bloomberg Terminal\nExperience\nInvestment Banking Associate | Goldman Sachs | New York, NY | 2023-03 - Current\n- Built three-statement operating and LBO models for $1.8B healthcare buyout.\n- Executed DCF valuation decks presented to Fortune 500 board committees.\nInvestment Banking Analyst | Lazard | New York, NY | 2020-07 - 2023-02\n- Closed 6 sell-side M&A transactions totaling $3.4B enterprise value.\n- Automated Capital IQ trading comps refresh templates cutting turnarounds 45%.\nEducation\nB.S. in Finance | Wharton School, University of Pennsylvania | 2016 - 2020\nCertifications\nCFA Level III Candidate | CFA Institute | 2025\nLanguages\nEnglish (Native)\nMandarin (Fluent)`;

describe('V8-10 Web Pipeline E2E Regression', () => {
  beforeEach(() => { resetBillingStoreForTests(); process.env['JA_RELEASE_MODE'] = 'public_free'; });
  afterEach(() => { resetBillingStoreForTests(); delete process.env['JA_RELEASE_MODE']; });

  it('POST /api/public/cv/parse recovers 6 roles, 44 bullets, and 0 LLM Evals from synthetic DBA DOCX upload & JSON', async () => {
    const docxBytes = buildSyntheticDbaDocx();
    const form = new FormData();
    form.append('file', new File([new Uint8Array(docxBytes)], 'arjun_mehta_dba.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }));
    form.append('mode', 'auto');
    const uploadRes = await parseCvPost(new Request('http://localhost/api/public/cv/parse', { method: 'POST', body: form }));
    expect(uploadRes.status).toBe(200);
    const uploaded = (await uploadRes.json()) as ParseApiBody;
    expect(uploaded.ok).toBe(true);
    expect(uploaded.v2.identity.fullName).toBe('Arjun Mehta');
    expect(uploaded.v2.contact.email).toBe('arjun.mehta@example.com');
    expect(uploaded.v2.contact.phone).toBe('+65-9000-1122');
    expect(uploaded.v2.experiences).toHaveLength(6);
    expect(uploaded.v2.experiences.reduce((n, e) => n + e.highlights.length, 0)).toBe(44);
    expect(uploaded.v2.certifications).toHaveLength(4);
    expect(uploaded.v2.languages).toHaveLength(5);
    expect(JSON.stringify(uploaded)).not.toContain('LLM Evals');
    expect(JSON.stringify(uploaded)).not.toContain('Parsed CV History');

    const tier0 = await unpackDocxBytes(docxBytes, inflateNode);
    const jsonRes = await parseCvPost(new Request('http://localhost/api/public/cv/parse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: tier0.plainText, fileName: 'arjun_mehta_dba.docx', extractedPayload: tier0, mode: 'tier1' }),
    }));
    expect(jsonRes.status).toBe(200);
    const jsonBody = (await jsonRes.json()) as ParseApiBody;
    expect(jsonBody.v2.experiences).toHaveLength(6);
    expect(jsonBody.v2.experiences.reduce((n, e) => n + e.highlights.length, 0)).toBe(44);

    const clientBaseCv = parseResumeTextToBaseCv(tier0.plainText, 'arjun_mehta_dba.docx', tier0);
    expect(clientBaseCv.v2?.extractionAudit.tierUsed).toBe('tier1');
    expect(clientBaseCv.v2?.certifications).toHaveLength(4);
    expect(clientBaseCv.v2?.languages).toHaveLength(5);
    expect(clientBaseCv.v2?.experiences).toHaveLength(6);
    expect(clientBaseCv.v2?.contact.links.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/public/cv/parse handles multi-domain text and generated DOCX roundtrip cleanly', async () => {
    const jsonRes = await parseCvPost(new Request('http://localhost/api/public/cv/parse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_FINANCE_CV, fileName: 'maya_chen.txt', mode: 'tier1' }),
    }));
    expect(jsonRes.status).toBe(200);
    const parsedJson = (await jsonRes.json()) as ParseApiBody;
    expect(parsedJson.ok).toBe(true);
    expect(parsedJson.v2.experiences).toHaveLength(2);
    expect(parsedJson.v2.experiences.reduce((n, e) => n + e.highlights.length, 0)).toBe(4);
    expect(JSON.stringify(parsedJson)).not.toContain('LLM Evals');

    const docxBytes = await generateDocxBuffer(buildCanonicalCvDocument({ baseCv: parsedJson.baseCv, theme: 'harvard_classic' }));
    const form = new FormData();
    form.append('file', new File([new Uint8Array(docxBytes)], 'maya_chen.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }));
    const uploadRes = await parseCvPost(new Request('http://localhost/api/public/cv/parse', { method: 'POST', body: form }));
    expect(uploadRes.status).toBe(200);
    const uploaded = (await uploadRes.json()) as ParseApiBody;
    expect(uploaded.ok).toBe(true);
    expect(uploaded.v2.identity.fullName.toUpperCase()).toBe('MAYA CHEN');
    expect(uploaded.v2.experiences.length).toBeGreaterThanOrEqual(2);
  });

  it('exports harvard_classic and minimalist_clean PDFs, DOCX, RenderCV YAML, and LaTeX with required headers', async () => {
    const baseCv = INITIAL_AUTOPILOT_STATE.baseCv;
    const u1 = '77777777-7777-4777-8777-777777777701';
    const u2 = '77777777-7777-4777-8777-777777777702';

    const harvardDoc = buildCanonicalCvDocument({ baseCv, theme: 'harvard_classic' });
    const pdfHarvard = await exportPdfPost(new Request('http://localhost/api/public/export-pdf', {
      method: 'POST', headers: authHeaders(u1), body: JSON.stringify({ document: harvardDoc }),
    }));
    expect(pdfHarvard.status).toBe(200);
    expect(pdfHarvard.headers.get('X-CV-Renderer')).toBeTruthy();
    expect(Number(pdfHarvard.headers.get('X-CV-Page-Count'))).toBeGreaterThanOrEqual(1);
    const harvardBytes = new Uint8Array(await pdfHarvard.arrayBuffer());
    expect(Buffer.from(harvardBytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
    expect(harvardBytes.byteLength).toBeGreaterThan(15_000);

    const minimalDoc = buildCanonicalCvDocument({ baseCv, theme: 'minimalist_clean' });
    const pdfMinimal = await exportPdfPost(new Request('http://localhost/api/public/export-pdf', {
      method: 'POST', headers: authHeaders(u1), body: JSON.stringify({ document: minimalDoc }),
    }));
    expect(pdfMinimal.status).toBe(200);
    expect(pdfMinimal.headers.get('X-CV-Renderer')).toBeTruthy();
    expect(Number(pdfMinimal.headers.get('X-CV-Page-Count'))).toBeGreaterThanOrEqual(1);
    const minimalBytes = new Uint8Array(await pdfMinimal.arrayBuffer());
    expect(Buffer.from(minimalBytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
    expect(minimalBytes.byteLength).toBeGreaterThan(15_000);

    const docxRes = await exportDocxPost(new Request('http://localhost/api/public/export-docx', {
      method: 'POST', headers: authHeaders(u1),
      body: JSON.stringify({ application: INITIAL_AUTOPILOT_STATE.applications[0], baseCv, theme: 'harvard_finance' }),
    }));
    expect(docxRes.status).toBe(200);
    const docxBytes = Buffer.from(await docxRes.arrayBuffer());
    expect(docxBytes.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(docxBytes.byteLength).toBeGreaterThan(4000);

    const yamlRes = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: authHeaders(u2), body: JSON.stringify({ format: 'yaml', document: harvardDoc }),
    }));
    expect(yamlRes.status).toBe(200);
    const yamlText = await yamlRes.text();
    expect(yamlText).toContain('cv:');
    expect(yamlText).toContain('design:');

    const texRes = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: authHeaders(u2), body: JSON.stringify({ format: 'tex', document: minimalDoc }),
    }));
    expect(texRes.status).toBe(200);
    const texText = await texRes.text();
    expect(texText).toContain('\\documentclass');
    expect(texText).toContain('\\begin{document}');
  });

  it('enforces 3-download cap, 15-min SHA-256 dedup, guest gate, 2-profile cap, and 7-day 1-loop Autopilot trial', async () => {
    const baseCv = INITIAL_AUTOPILOT_STATE.baseCv;
    const doc1 = buildCanonicalCvDocument({ baseCv, theme: 'harvard_classic' });
    const doc2 = buildCanonicalCvDocument({ baseCv, theme: 'minimalist_clean' });
    const doc3 = buildCanonicalCvDocument({ baseCv, theme: 'classic_engineering' });

    const guest1 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: 'yaml', document: doc1 }),
    }));
    expect(guest1.status).toBe(200);
    expect(guest1.headers.get('X-Quota-Remaining')).toBe('2');
    const c1 = guest1.headers.get('Set-Cookie')!.split(';')[0]!;
    const guest2 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: c1 }, body: JSON.stringify({ format: 'tex', document: doc1 }),
    }));
    expect(guest2.status).toBe(200);
    expect(guest2.headers.get('X-Quota-Remaining')).toBe('1');
    const c2 = guest2.headers.get('Set-Cookie')!.split(';')[0]!;
    const guest3 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: c2 }, body: JSON.stringify({ format: 'yaml', document: doc2 }),
    }));
    expect(guest3.status).toBe(200);
    expect(guest3.headers.get('X-Quota-Remaining')).toBe('0');
    const c3 = guest3.headers.get('Set-Cookie')!.split(';')[0]!;
    const guest4 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: c3 }, body: JSON.stringify({ format: 'tex', document: doc3 }),
    }));
    expect(guest4.status).toBe(401);

    const dl1 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ format: 'yaml', document: doc1 }),
    }));
    expect(dl1.status).toBe(200);
    expect(dl1.headers.get('X-Quota-Remaining')).toBe('2');

    const dl1Dedup = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ format: 'yaml', document: doc1 }),
    }));
    expect(dl1Dedup.status).toBe(200);
    expect(dl1Dedup.headers.get('X-Quota-Remaining')).toBe('2');

    const dl2 = await exportSourcePost(new Request('http://localhost/api/v1/export/source', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ format: 'yaml', document: doc2 }),
    }));
    expect(dl2.status).toBe(200);
    expect(dl2.headers.get('X-Quota-Remaining')).toBe('1');

    const dl3 = await exportPdfPost(new Request('http://localhost/api/public/export-pdf', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ document: doc3 }),
    }));
    expect(dl3.status).toBe(200);
    expect(dl3.headers.get('X-Quota-Remaining')).toBe('0');

    const dl4Blocked = await exportDocxPost(new Request('http://localhost/api/public/export-docx', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ application: INITIAL_AUTOPILOT_STATE.applications[0], baseCv, theme: 'engineering_ats' }),
    }));
    expect(dl4Blocked.status).toBe(402);

    const put3Profiles = await statePut(new Request('http://localhost/api/v1/autopilot/state', {
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(buildLoopState([true, false, false], false)),
    }));
    expect(put3Profiles.status).toBe(402);

    const cycleOk = await runCyclePost(new Request('http://localhost/api/v1/autopilot/run-cycle', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ state: buildLoopState([true, false], true) }),
    }));
    expect(cycleOk.status).toBe(200);

    const cycle2Active = await runCyclePost(new Request('http://localhost/api/v1/autopilot/run-cycle', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ state: buildLoopState([true, true], true) }),
    }));
    expect(cycle2Active.status).toBe(402);

    const store = createEntitlementStore();
    const t0 = new Date('2026-12-01T00:00:00.000Z');
    const tExpired = new Date('2026-12-09T00:00:00.000Z');
    expect((await assertAutopilotEligible({ userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: true, now: t0 }, { store })).allowed).toBe(true);
    const expired = await assertAutopilotEligible({ userId: USER_ID, activeLoopsCount: 1, masterAutopilotEnabled: true, now: tExpired }, { store });
    expect(expired.allowed).toBe(false);
    if (!expired.allowed) expect(expired.status).toBe(402);
  });
});
