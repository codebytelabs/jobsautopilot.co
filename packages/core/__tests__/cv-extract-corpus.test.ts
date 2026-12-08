import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { cvProfileDtoToCanonicalV2, parseCvTier1, unpackDocxBytes, verifyExtractedCvProvenance } from '../src/cv-extract';
import { generateDocxBuffer } from '../src/docx/generator';
import { renderPdfExportResult } from '../src/server/pdf';
import { buildCanonicalCvDocument, restitchCvForJobV2 } from '../src/tailoring';
import { projectV2ToLegacyBaseCv, type CvProfileV2, type PortalJob } from '../src/types';

const inflateNode = async (slice: Uint8Array): Promise<Uint8Array> => inflateRawSync(slice);

interface DomainFixture {
  readonly domain: string;
  readonly fileName: string;
  readonly expectedSkills: readonly string[];
  readonly bannedClaims: readonly string[];
  readonly requiredLanguages: readonly string[];
  readonly requiredCert: string;
  readonly job: PortalJob;
  readonly text: string;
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
        : `Delivered role ${idx + 1} milestone ${b + 1} improving MSSQL, Oracle, and Sybase ASE availability by ${20 + b}%.`, true),
    ).join('');
    return `<w:tr><w:tc>${xmlPara(period)}</w:tc><w:tc>${xmlPara(title)}${xmlPara(comp)}${bullets}</w:tc></w:tr>`;
  }).join('');
  const sidebar = [
    xmlPara('Contact'), xmlPara('Singapore'), xmlPara('+65-9000-1122'),
    '<w:p><w:hyperlink r:id="rId1"><w:r><w:t>arjun.mehta@example.com</w:t></w:r></w:hyperlink></w:p>',
    '<w:p><w:hyperlink r:id="rId2"><w:r><w:t>LinkedIn</w:t></w:r></w:hyperlink></w:p>',
    xmlPara('Skills'),
    xmlPara('Databases: Azure SQL DB, MSSQL, Oracle, Sybase ASE, PostgreSQL'),
    xmlPara('Automation: PowerShell, Azure CLI, NetBackup, CommVault, Linux'),
    xmlPara('Languages'),
    xmlPara('English (Fluent)'), xmlPara('Hindi (Native)'), xmlPara('Tamil (Native)'),
    xmlPara('Telugu (Conversational)'), xmlPara('Mandarin (Basic)'),
  ].join('');
  const main = [
    xmlPara('Summary'), xmlPara('Principal DBA with 15+ years managing mission-critical MSSQL, Oracle, Sybase ASE, and Azure SQL estates.'),
    xmlPara('Work History'), `<w:tbl>${roleRows}</w:tbl>`,
    xmlPara('Education'), xmlPara('Bachelor of Engineering | National Technical University | 2005 - 2009'),
    xmlPara('Certifications'),
    xmlPara('Microsoft Certified Azure Database Administrator | Microsoft | 2023'),
    xmlPara('Helios Gold Engineering Excellence | Helios Financial | 2022'),
    xmlPara('AWS Certified Database Specialty | Amazon Web Services | 2021'),
    xmlPara('Oracle Certified Professional DBA | Oracle | 2018'),
  ].join('');
  const banner = `${xmlPara('Arjun Mehta')}${xmlPara('Senior Database Infrastructure Engineer')}`;
  const docXml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${banner}<w:tbl><w:tr><w:tc>${sidebar}</w:tc><w:tc>${main}</w:tc></w:tr></w:tbl></w:body></w:document>`;
  const relsXml = '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="mailto:arjun.mehta@example.com" TargetMode="External"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://linkedin.com/in/arjun-mehta-dba" TargetMode="External"/></Relationships>';
  return makeZipBytes([['word/document.xml', docXml], ['word/_rels/document.xml.rels', relsXml]]);
}

function makeJob(title: string, company: string, requiredSkills: readonly string[]): PortalJob {
  return {
    id: `job-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title, company, location: 'Singapore', countryCode: 'SG', workMode: 'hybrid', salaryLabel: '', salaryMinUsd: 0,
    atsProvider: 'Greenhouse', directAutoApplySupported: true, hasCaptchaOrLoginWall: false, visaFriendly: true,
    verifiedActive: true, postedAgo: '1d', matchedLoopId: 'loop-1', matchScore: 90, matchReasons: [],
    requiredSkills: [...requiredSkills], descriptionSummary: `${title} role at ${company}`, sourceUrl: 'https://example.com', status: 'discovered',
  };
}

function parseTextToVerifiedV2(rawText: string, fileName: string): CvProfileV2 {
  const dto = parseCvTier1(rawText, fileName);
  return verifyExtractedCvProvenance(rawText, cvProfileDtoToCanonicalV2(dto, 'tier1'));
}

async function inspectPdfFonts(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes);
  const fonts: string[] = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict) {
      const bf = obj.get(PDFName.of('BaseFont'));
      if (bf) fonts.push(bf.toString());
    }
  }
  return fonts;
}

function unpackDocxXml(buffer: Buffer): string {
  const dir = mkdtempSync(join(tmpdir(), 'ja-corpus-docx-'));
  const file = join(dir, 'cv.docx');
  writeFileSync(file, buffer);
  const docXml = execFileSync('unzip', ['-p', file, 'word/document.xml'], { encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return docXml;
}

const DOMAIN_FIXTURES: readonly DomainFixture[] = [
  {
    domain: 'Finance / IB Analyst', fileName: 'maya_chen_ib_analyst.txt',
    expectedSkills: ['DCF Valuation', 'LBO Modeling', 'M&A Advisory', 'Bloomberg Terminal'],
    bannedClaims: ['LLM Evals', 'Parsed CV History', 'Software & Platform Engineer', 'AI Platform Engineer'],
    requiredLanguages: ['English', 'Mandarin'], requiredCert: 'CFA Level III',
    job: makeJob('Investment Banking Associate', 'Morgan Stanley', ['DCF Valuation', 'M&A Advisory', 'Financial Modeling']),
    text: `Maya Chen\nInvestment Banking Associate\nNew York, NY\nmaya.chen@finance-example.com | +1-212-555-0148 | https://linkedin.com/in/mayachen-ib\nSummary\nInvestment banking analyst executing cross-border M&A, debt financing, and DCF valuation models across TMT clients.\nSkills\nValuation: DCF Valuation, LBO Modeling, M&A Advisory, Comparable Companies | Tools: Bloomberg Terminal, Capital IQ\nExperience\nInvestment Banking Associate | Goldman Sachs | New York, NY | 2023-03 - Current\n- Built three-statement operating and LBO models for $1.8B healthcare buyout across 4 bidding rounds.\n- Executed DCF valuation and precedent transaction decks presented to Fortune 500 board committees.\n- Coordinated due diligence data rooms with legal, tax, and audit advisors across 14 workstreams.\n- Mentored 5 incoming analysts on accretion/dilution sensitivity schedules and pitchbook QC.\nInvestment Banking Analyst | Lazard | New York, NY | 2020-07 - 2023-02\n- Closed 6 sell-side M&A transactions totaling $3.4B enterprise value in enterprise software.\n- Authored confidential information memoranda and management presentation financial exhibits.\n- Automated Capital IQ trading comps refresh templates reducing weekly turnarounds by 45%.\n- Supported fairness opinion valuation memos for special committee board reviews.\nEducation\nB.S. in Finance | Wharton School, University of Pennsylvania | 2016 - 2020\nCertifications\nCFA Level III Candidate | CFA Institute | 2025\nLanguages\nEnglish (Native)\nMandarin (Fluent)`,
  },
  {
    domain: 'Software Engineer', fileName: 'liam_oconnor_swe.txt',
    expectedSkills: ['Go', 'TypeScript', 'Kubernetes', 'PostgreSQL'],
    bannedClaims: ['LLM Evals', 'Parsed CV History', 'AI Platform Engineer'],
    requiredLanguages: ['English', 'Irish'], requiredCert: 'AWS Certified Solutions Architect',
    job: makeJob('Staff Backend Engineer', 'Stripe', ['Go', 'PostgreSQL', 'Kubernetes']),
    text: `Liam O'Connor\nStaff Backend Engineer\nDublin, Ireland\nliam.oconnor@swe-example.com | +353-87-555-0192 | https://github.com/liamoconnor\nSummary\nDistributed systems engineer specializing in Go payment ledgers, PostgreSQL sharding, and Kubernetes reliability.\nSkills\nLanguages: Go, TypeScript, SQL | Infrastructure: Kubernetes, PostgreSQL, Kafka, Terraform, AWS\nExperience\nStaff Backend Engineer | Stripe | Dublin, Ireland | 2022-04 - Current\n- Designed idempotent Go settlement workers processing 38,000 transactions/sec with 99.995% availability.\n- Partitioned multi-terabyte PostgreSQL ledger tables reducing p99 write latency by 42%.\n- Led zero-downtime Kubernetes cluster upgrades across 3 European availability zones.\n- Standardized distributed tracing and SLO error-budget alerts for 18 payment microservices.\nSenior Software Engineer | Datadog | Dublin, Ireland | 2019-06 - 2022-03\n- Built high-cardinality time-series ingestion pipelines in Go handling 2.4M metrics/sec.\n- Reduced Kafka consumer lag by 61% through adaptive batching and backpressure tuning.\n- Delivered TypeScript observability dashboards adopted by 1,400+ enterprise engineering teams.\n- Automated Terraform multi-region failover drills cutting mean recovery time to 4 minutes.\nEducation\nB.Sc. in Computer Science | Trinity College Dublin | 2015 - 2019\nCertifications\nAWS Certified Solutions Architect | Amazon Web Services | 2023\nLanguages\nEnglish (Native)\nIrish (Conversational)`,
  },
  {
    domain: 'Product Manager', fileName: 'priya_nair_pm.txt',
    expectedSkills: ['Product Strategy', 'Roadmapping', 'A/B Testing', 'SQL'],
    bannedClaims: ['LLM Evals', 'Parsed CV History', 'Software & Platform Engineer', 'AI Platform Engineer'],
    requiredLanguages: ['English', 'Hindi'], requiredCert: 'Pragmatic Certified Product Manager',
    job: makeJob('Group Product Manager', 'Atlassian', ['Product Strategy', 'Roadmapping', 'OKRs']),
    text: `Priya Nair\nSenior Product Manager\nSingapore\npriya.nair@pm-example.com | +65-9123-4567 | https://linkedin.com/in/priyanair-pm\nSummary\nB2B SaaS product leader driving self-serve onboarding, pricing experiments, and enterprise adoption across APAC.\nSkills\nProduct: Product Strategy, Roadmapping, OKRs, A/B Testing | Analytics: SQL, Amplitude, Mixpanel\nExperience\nSenior Product Manager | Atlassian | Singapore | 2022-01 - Current\n- Launched workflow automation builder lifting paid workspace conversion by 19% across 45,000 teams.\n- Owned quarterly OKRs and product roadmap across 3 cross-functional squads of 24 engineers and designers.\n- Executed 28 controlled A/B testing experiments adding $6.2M incremental ARR.\n- Partnered with enterprise sales on SOC2 permissions unlocking 14 Fortune 1000 accounts.\nProduct Manager | Grab | Singapore | 2019-03 - 2021-12\n- Redesigned merchant payout reconciliation portal cutting support tickets by 34%.\n- Conducted 60+ qualitative merchant interviews across Singapore, Indonesia, and Malaysia.\n- Defined SQL cohort retention dashboards tracking D30 merchant activation metrics.\n- Shipped instant settlement onboarding reducing KYC drop-off by 22%.\nEducation\nMBA | INSEAD | 2018 - 2019\nCertifications\nPragmatic Certified Product Manager | Pragmatic Institute | 2021\nLanguages\nEnglish (Fluent)\nHindi (Native)`,
  },
  {
    domain: 'Data Scientist', fileName: 'elena_rostova_ds.txt',
    expectedSkills: ['Python', 'PyTorch', 'Causal Inference', 'SQL'],
    bannedClaims: ['Parsed CV History', 'Software & Platform Engineer'],
    requiredLanguages: ['English', 'German'], requiredCert: 'TensorFlow Developer Certificate',
    job: makeJob('Principal Data Scientist', 'Spotify', ['Python', 'Causal Inference', 'PyTorch']),
    text: `Elena Rostova\nLead Data Scientist\nBerlin, Germany\nelena.rostova@ds-example.com | +49-170-555-0183 | https://github.com/elenarostova\nSummary\nQuantitative data scientist focused on causal inference, uplift modeling, and PyTorch ranking algorithms at scale.\nSkills\nModeling: Python, PyTorch, Causal Inference, Uplift Modeling | Data: SQL, Spark, Snowflake, dbt\nExperience\nLead Data Scientist | Spotify | Berlin, Germany | 2021-09 - Current\n- Built PyTorch two-tower recommendation models increasing playlist completion rate by 11.4%.\n- Applied causal inference synthetic control frameworks to measure podcast ad lift across 12 markets.\n- Engineered Snowflake and dbt feature pipelines serving 85M daily active listener profiles.\n- Established experimentation guardrails preventing novelty bias across 120+ annual launches.\nSenior Data Scientist | Zalando | Berlin, Germany | 2018-10 - 2021-08\n- Developed gradient-boosted size-return propensity models saving EUR 9.5M in reverse logistics.\n- Designed Spark batch scoring pipelines processing 40M weekly catalog impressions.\n- Automated SQL anomaly detection alerts for checkout conversion funnel regressions.\n- Presented quarterly churn driver readouts to VP Growth and Finance stakeholders.\nEducation\nM.Sc. in Statistics | Humboldt University of Berlin | 2016 - 2018\nCertifications\nTensorFlow Developer Certificate | Google | 2022\nLanguages\nGerman (Fluent)\nEnglish (Fluent)`,
  },
  {
    domain: 'Healthcare Nurse / Clinician', fileName: 'marcus_johnson_rn.txt',
    expectedSkills: ['ICU Triage', 'Ventilator Management', 'Epic EHR', 'HIPAA'],
    bannedClaims: ['LLM Evals', 'Parsed CV History', 'Software & Platform Engineer', 'AI Platform Engineer'],
    requiredLanguages: ['English', 'Spanish'], requiredCert: 'CCRN Critical Care Registered Nurse',
    job: makeJob('Charge ICU Registered Nurse', 'Mayo Clinic', ['ICU Triage', 'Ventilator Management', 'Epic EHR']),
    text: `Marcus Johnson, RN\nCritical Care ICU Nurse\nBoston, MA\nmarcus.johnson@clinical-example.com | +1-617-555-0171 | https://linkedin.com/in/marcusjohnson-rn\nSummary\nBoard-certified critical care registered nurse managing high-acuity ICU patients, ventilator weaning, and HIPAA Epic EHR workflows.\nSkills\nClinical: ICU Triage, Ventilator Management, Hemodynamic Monitoring | Systems: Epic EHR, HIPAA\nExperience\nCritical Care Registered Nurse | Massachusetts General Hospital | Boston, MA | 2021-02 - Current\n- Managed 1:1 and 1:2 high-acuity post-op cardiac ICU caseloads across 18-bed surgical unit.\n- Led early sepsis bundle compliance initiative improving 3-hour antibiotic adherence from 79% to 96%.\n- Documented real-time arterial line and ventilator weaning flowsheets in Epic EHR under HIPAA rules.\n- Precepted 11 new graduate RNs on rapid response triage and code blue stabilization protocols.\nRegistered Nurse — Medical ICU | Johns Hopkins Hospital | Baltimore, MD | 2018-05 - 2021-01\n- Administered vasoactive drips, CRRT dialysis circuits, and endotracheal suctioning protocols.\n- Reduced central line-associated bloodstream infection rates by 38% over 6 consecutive quarters.\n- Coordinated multidisciplinary daily rounds with intensivists, respiratory therapists, and pharmacists.\n- Maintained 100% medication barcode administration accuracy across 2,400+ critical care shifts.\nEducation\nB.S. in Nursing (BSN) | University of Maryland | 2014 - 2018\nCertifications\nCCRN Critical Care Registered Nurse | AACN | 2022\nACLS Advanced Cardiac Life Support | American Heart Association | 2024\nLanguages\nEnglish (Native)\nSpanish (Conversational)`,
  },
];

describe('V8-10 Golden Corpus & Multi-Domain CV Regression', () => {
  it('recovers 6/6 roles, 44/44 bullets, 4/4 certs, 5/5 languages from synthetic 2-column DBA DOCX with zero hallucinations', async () => {
    const bytes = buildSyntheticDbaDocx();
    const tier0 = await unpackDocxBytes(bytes, inflateNode);
    expect(tier0.links.some((l) => l.url === 'mailto:arjun.mehta@example.com')).toBe(true);
    expect(tier0.links.some((l) => l.url === 'https://linkedin.com/in/arjun-mehta-dba')).toBe(true);

    const dto = parseCvTier1(tier0, 'arjun_mehta_dba.docx');
    const v2 = verifyExtractedCvProvenance(tier0.plainText, cvProfileDtoToCanonicalV2(dto, 'tier1'));
    expect(v2.experiences).toHaveLength(6);
    expect(v2.experiences.reduce((sum, e) => sum + e.highlights.length, 0)).toBe(44);
    expect(v2.certifications).toHaveLength(4);
    expect(v2.languages).toHaveLength(5);
    expect(v2.contact.phone).toBe('+65-9000-1122');
    expect(v2.contact.email).toBe('arjun.mehta@example.com');

    const serialized = JSON.stringify(v2);
    expect(serialized).not.toContain('LLM Evals');
    expect(serialized).not.toContain('Parsed CV History');
    expect(serialized).not.toContain('Software & Platform Engineer');

    const overlay = restitchCvForJobV2(v2, makeJob('Senior Database Administrator', 'Helios Financial', ['MSSQL', 'Oracle', 'Azure SQL DB']), { pageDensity: 'full_unabridged' });
    expect(overlay.experiences).toHaveLength(6);
    expect(overlay.experiences.reduce((sum, e) => sum + e.bullets.filter((b) => b.visible).length, 0)).toBe(44);

    const baseCv = projectV2ToLegacyBaseCv(v2);
    for (const theme of ['harvard_classic', 'minimalist_clean'] as const) {
      const doc = buildCanonicalCvDocument({ baseCv, theme });
      const pdf = await renderPdfExportResult(doc, { useSandbox: false });
      expect(Buffer.from(pdf.buffer.slice(0, 5)).toString('ascii')).toBe('%PDF-');
      expect(pdf.buffer.byteLength).toBeGreaterThan(15_000);
      expect(pdf.pageCount).toBeGreaterThanOrEqual(1);
      const fonts = await inspectPdfFonts(pdf.buffer);
      expect(fonts.some((f) => f.includes(theme === 'harvard_classic' ? 'EBGaramond' : 'LiberationSerif'))).toBe(true);

      const docx = await generateDocxBuffer(doc);
      expect(docx.subarray(0, 2).toString('ascii')).toBe('PK');
      const docXml = unpackDocxXml(docx);
      expect(docXml).toContain('Telugu');
      expect(docXml).toContain('Azure Database Administrator');
    }
  });

  it('extracts and restitches 5 multi-domain CVs cleanly with zero 3-bullet cap or AI hallucinations', async () => {
    for (const fixture of DOMAIN_FIXTURES) {
      const v2 = parseTextToVerifiedV2(fixture.text, fixture.fileName);
      expect(v2.experiences, fixture.domain).toHaveLength(2);
      expect(v2.experiences.reduce((sum, e) => sum + e.highlights.length, 0), fixture.domain).toBe(8);
      expect(v2.education.length, fixture.domain).toBeGreaterThanOrEqual(1);
      expect(v2.certifications.length, fixture.domain).toBeGreaterThanOrEqual(1);
      expect(v2.languages.length, fixture.domain).toBeGreaterThanOrEqual(2);

      const serialized = JSON.stringify(v2);
      const skillsLower = v2.skillCategories.flatMap((c) => c.items).map((s) => s.toLowerCase());
      for (const expectedSkill of fixture.expectedSkills) {
        expect(skillsLower.some((s) => s.includes(expectedSkill.toLowerCase())), `${fixture.domain}:${expectedSkill}`).toBe(true);
      }
      for (const banned of fixture.bannedClaims) expect(serialized, `${fixture.domain}:${banned}`).not.toContain(banned);

      const overlay = restitchCvForJobV2(v2, fixture.job, { pageDensity: 'full_unabridged' });
      expect(overlay.experiences, fixture.domain).toHaveLength(2);
      for (const exp of overlay.experiences) expect(exp.bullets.filter((b) => b.visible), fixture.domain).toHaveLength(4);
      expect(overlay.tailoredSummary, fixture.domain).not.toMatch(/production AI systems/i);

      const docx = await generateDocxBuffer(buildCanonicalCvDocument({ baseCv: projectV2ToLegacyBaseCv(v2), theme: 'harvard_classic' }));
      expect(docx.subarray(0, 2).toString('ascii')).toBe('PK');
      const docXml = unpackDocxXml(docx);
      expect(docXml, fixture.domain).toContain(fixture.requiredCert);
      for (const lang of fixture.requiredLanguages) expect(docXml, fixture.domain).toContain(lang);
    }
  });

  it('generates valid embedded-font PDFs and OOXML DOCX for harvard_classic and minimalist_clean across domains', async () => {
    const financeV2 = parseTextToVerifiedV2(DOMAIN_FIXTURES[0]!.text, DOMAIN_FIXTURES[0]!.fileName);
    const nurseV2 = parseTextToVerifiedV2(DOMAIN_FIXTURES[4]!.text, DOMAIN_FIXTURES[4]!.fileName);
    for (const [v2, theme, expectedFont] of [
      [financeV2, 'harvard_classic', 'EBGaramond'],
      [nurseV2, 'minimalist_clean', 'LiberationSerif'],
    ] as const) {
      const doc = buildCanonicalCvDocument({ baseCv: projectV2ToLegacyBaseCv(v2), theme });
      const pdf = await renderPdfExportResult(doc, { useSandbox: false });
      expect(Buffer.from(pdf.buffer.slice(0, 5)).toString('ascii')).toBe('%PDF-');
      expect(pdf.buffer.byteLength).toBeGreaterThan(15_000);
      const fonts = await inspectPdfFonts(pdf.buffer);
      expect(fonts.some((f) => f.includes(expectedFont))).toBe(true);
      expect((await PDFDocument.load(pdf.buffer)).getPageCount()).toBe(pdf.pageCount);

      const docx = await generateDocxBuffer(doc);
      expect(docx.subarray(0, 2).toString('ascii')).toBe('PK');
      const docXml = unpackDocxXml(docx);
      expect(docXml).toContain(v2.languages[0]!.name);
      expect(docXml).toContain(v2.certifications[0]!.name);
    }
  });
});
