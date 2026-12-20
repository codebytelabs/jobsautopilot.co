import { describe, expect, it } from 'vitest';
import { CV_ARCHETYPES, resolveDocumentPresentation, type CanonicalArchetypeId } from '../src/country/archetype-resolver';
import { buildSampleCvCompilerInput, computeKeywordCoverage, evaluateCompiledCvAts } from '../src/tailoring/ats-verifier';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import { verifyDocumentClaimsBeforeExport } from '../src/tailoring/export-claim-guard';
import { restitchCvForJob } from '../src/tailoring/restitcher';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '../src/types/autopilot';
import { DEFAULT_ANSWER_VAULT, type AnswerVault } from '../src/types/studio-v3';

const ALL_ARCHETYPES: readonly CanonicalArchetypeId[] = Object.keys(CV_ARCHETYPES) as CanonicalArchetypeId[];

function makeBaseCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Priya Nair',
    headline: 'Senior Platform Engineer',
    location: 'Singapore',
    email: 'priya.nair@example.com',
    summary: 'Platform engineer building reliable Go and Kubernetes services for financial infrastructure.',
    skills: ['Go', 'Kubernetes', 'PostgreSQL', 'Terraform'],
    education: 'B.Eng. Computer Engineering, NUS',
    languages: ['English'],
    experiences: [{
      id: 'exp-1',
      roleTitle: 'Senior Platform Engineer',
      company: 'Meridian Pay',
      period: '2022 – Present',
      location: 'Singapore',
      bullets: ['Scaled Go settlement APIs to 180M requests/month with 99.95% availability.'],
    }],
    sourceFileName: 'priya_nair.pdf',
    updatedAt: '2026-12-20T00:00:00.000Z',
    ...overrides,
  };
}

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-sg',
    name: 'Platform Engineer',
    roleTitles: ['Senior Platform Engineer'],
    targetCountries: ['SG'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 120000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'copilot',
    dreamThreshold: 88,
    dailyLimit: 5,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kubernetes'],
    accentAngle: 'reliable platform engineering',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    ...overrides,
  };
}

function makeJob(overrides: Partial<PortalJob> = {}): PortalJob {
  return {
    id: 'job-1',
    title: 'Senior Platform Engineer',
    company: 'CloudCore',
    location: 'San Francisco, CA',
    countryCode: 'US',
    workMode: 'remote',
    salaryLabel: '$190k–$220k',
    salaryMinUsd: 190000,
    atsProvider: 'Ashby',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2h ago',
    matchedLoopId: 'loop-sg',
    matchScore: 84,
    matchReasons: ['Matches Go and Kubernetes'],
    requiredSkills: ['Go', 'Kubernetes'],
    descriptionSummary: 'Scale distributed Go services.',
    sourceUrl: 'https://jobs.ashbyhq.com/cloudcore/1',
    status: 'discovered',
    ...overrides,
  };
}

function makePopulatedVault(): AnswerVault {
  return {
    ...DEFAULT_ANSWER_VAULT,
    workAuthorizationSummary: 'Singapore Citizen',
    requireSponsorshipDefault: true,
    noticePeriodLabel: '1 month',
    compensationExpectation: 'SGD 185k base',
    cefrLanguagesSummary: 'English C2',
    optionalNationality: 'Singapore',
    showPhotoPlaceholder: false,
  };
}

describe('LR-05 resolveDocumentPresentation precedence', () => {
  it('follows strict precedence from explicit document override down to global A4 default', () => {
    const override = resolveDocumentPresentation({
      documentArchetype: 'eu_dach_a4',
      globalPreference: 'americas_letter',
      jobCountryCode: 'SG',
      profileTargetCountries: ['US'],
      candidateLocation: 'Singapore',
    });
    expect(override.source).toBe('document_override');
    expect(override.archetype.id).toBe('eu_dach_a4');
    expect(override.paperSize).toBe('A4');

    const globalPref = resolveDocumentPresentation({
      documentArchetype: 'auto',
      globalPreference: 'uk_commonwealth_a4',
      jobCountryCode: 'US',
      profileTargetCountries: ['US'],
      candidateLocation: 'Austin, TX',
    });
    expect(globalPref.source).toBe('global_preference');
    expect(globalPref.archetype.id).toBe('uk_commonwealth_a4');
  });

  it('keeps Singapore Base CV on APAC A4 even when feed contains US jobs, while tailored US job uses Letter', () => {
    const baseCv = resolveDocumentPresentation({
      isBaseCv: true,
      jobCountryCode: 'US',
      profileTargetCountries: ['SG'],
      candidateLocation: 'Singapore',
    });
    expect(baseCv.archetype.id).toBe('apac_metrics_a4');
    expect(baseCv.paperSize).toBe('A4');
    expect(baseCv.source).toBe('profile_target');

    const baseCvLocOnly = resolveDocumentPresentation({
      isBaseCv: true,
      jobCountryCode: 'US',
      profileTargetCountries: ['WORLDWIDE_REMOTE'],
      candidateLocation: 'Singapore',
    });
    expect(baseCvLocOnly.archetype.id).toBe('apac_metrics_a4');
    expect(baseCvLocOnly.paperSize).toBe('A4');
    expect(baseCvLocOnly.source).toBe('candidate_location');

    const tailoredUs = resolveDocumentPresentation({
      isBaseCv: false,
      jobCountryCode: 'US',
      profileTargetCountries: ['SG'],
      candidateLocation: 'Singapore',
    });
    expect(tailoredUs.archetype.id).toBe('americas_letter');
    expect(tailoredUs.paperSize).toBe('letter');
    expect(tailoredUs.source).toBe('job_market');
  });

  it('uses neutral A4 for worldwide or ambiguous multi-location markets and Letter for US-only explicit target', () => {
    const worldwide = resolveDocumentPresentation({
      isBaseCv: false,
      jobCountryCode: 'Worldwide Remote',
      profileTargetCountries: ['WORLDWIDE_REMOTE'],
      candidateLocation: 'Remote',
    });
    expect(worldwide.archetype.id).toBe('global_universal_a4');
    expect(worldwide.paperSize).toBe('A4');
    expect(worldwide.source).toBe('global_default');

    const multiMarket = resolveDocumentPresentation({
      isBaseCv: false,
      jobCountryCode: 'US / UK',
      profileTargetCountries: ['WORLDWIDE_REMOTE'],
      candidateLocation: '',
    });
    expect(multiMarket.archetype.id).toBe('global_universal_a4');
    expect(multiMarket.paperSize).toBe('A4');
    expect(multiMarket.source).toBe('global_default');

    const usOnlyTarget = resolveDocumentPresentation({
      isBaseCv: true,
      profileTargetCountries: ['US'],
      candidateLocation: '',
    });
    expect(usOnlyTarget.archetype.id).toBe('americas_letter');
    expect(usOnlyTarget.paperSize).toBe('letter');
    expect(usOnlyTarget.source).toBe('profile_target');
  });
});

describe('LR-05 canonical parity: Letter summary & zero compliance auto-strips', () => {
  it('retains nonempty grounded summary on Letter by default and omits only when includeSummary is false', () => {
    const baseCv = makeBaseCv();
    const letterDoc = buildCanonicalCvDocument({ baseCv, archetype: 'americas_letter' });
    expect(letterDoc.policy.showSummary).toBe(true);
    expect(letterDoc.summary).toBe(baseCv.summary);

    const compactLetter = buildCanonicalCvDocument({ baseCv, archetype: 'americas_letter', pageDensity: '1_page_compact' });
    expect(compactLetter.summary).toBe(baseCv.summary);
    expect(compactLetter.contact.headline).toBe(baseCv.headline);

    const omitted = buildCanonicalCvDocument({ baseCv, archetype: 'americas_letter', includeSummary: false });
    expect(omitted.summary).toBeUndefined();
  });

  it('removes visa/sponsorship, work-rights, notice, nationality, and compensation auto-strips on all 8 archetypes', () => {
    const baseCv = makeBaseCv();
    const packet = restitchCvForJob(baseCv, makeLoop(), makeJob());
    const vault = makePopulatedVault();
    for (const archetype of ALL_ARCHETYPES) {
      const doc = buildCanonicalCvDocument({ baseCv, packet, archetype, vault });
      expect(doc.policy.complianceStripFields).toEqual([]);
      expect(doc.complianceItems).toEqual([]);
      const serialized = JSON.stringify(doc);
      expect(serialized).not.toContain('Visa: Sponsorship required');
      expect(serialized).not.toContain('Work rights:');
      expect(serialized).not.toContain('Notice period:');
      expect(serialized).not.toContain('Nationality:');
      expect(serialized).not.toContain('Compensation:');
      expect(serialized).not.toContain('SGD 185k');
    }
  });
});

describe('LR-05 verifyDocumentClaimsBeforeExport hard gate', () => {
  it('allows grounded documents and neutral cover text without false positives', () => {
    const baseCv = makeBaseCv();
    const doc = buildCanonicalCvDocument({ baseCv, archetype: 'apac_metrics_a4' });
    const sourceFacts = [baseCv.headline, baseCv.summary, ...baseCv.experiences.flatMap((e) => e.bullets)];
    const res = verifyDocumentClaimsBeforeExport({
      doc,
      sourceFacts,
      attestedSkills: baseCv.skills,
      coverText: "I'd welcome the chance to discuss the role and share more about this work.",
    });
    expect(res).toEqual({ ok: true });
  });

  it('blocks fabricated skills, fabricated metrics, fabricated cover claims, and empty sourceFacts', () => {
    const baseCv = makeBaseCv();
    const sourceFacts = [baseCv.headline, baseCv.summary, ...baseCv.experiences.flatMap((e) => e.bullets)];

    const fabSkillDoc = buildCanonicalCvDocument({
      baseCv: makeBaseCv({ skills: [...baseCv.skills, 'Kafka', 'Rust'] }),
      archetype: 'americas_letter',
    });
    const skillRes = verifyDocumentClaimsBeforeExport({ doc: fabSkillDoc, sourceFacts, attestedSkills: baseCv.skills });
    expect(skillRes.ok).toBe(false);
    if (!skillRes.ok) {
      expect(skillRes.code).toBe('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
      expect(skillRes.unverified.join(' ')).toContain('Kafka');
      expect(skillRes.unverified.join(' ')).toContain('Rust');
    }

    const fabMetricDoc = buildCanonicalCvDocument({
      baseCv: makeBaseCv({
        experiences: [{
          ...baseCv.experiences[0]!,
          bullets: ['Scaled Go settlement APIs to 99.99% uptime at 12ms p99 latency.'],
        }],
      }),
      archetype: 'americas_letter',
    });
    const metricRes = verifyDocumentClaimsBeforeExport({ doc: fabMetricDoc, sourceFacts, attestedSkills: baseCv.skills });
    expect(metricRes.ok).toBe(false);
    if (!metricRes.ok) {
      expect(metricRes.code).toBe('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
      expect(metricRes.unverified.join(' ')).toContain('99.99%');
    }

    const cleanDoc = buildCanonicalCvDocument({ baseCv, archetype: 'apac_metrics_a4' });
    const coverRes = verifyDocumentClaimsBeforeExport({
      doc: cleanDoc,
      sourceFacts,
      attestedSkills: baseCv.skills,
      coverText: 'I tuned Redis and Kafka pipelines down to 4ms p99 latency.',
    });
    expect(coverRes.ok).toBe(false);
    if (!coverRes.ok) {
      expect(coverRes.code).toBe('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
      expect(coverRes.unverified.join(' ')).toMatch(/Redis|Kafka|4ms|p99/);
    }

    const emptyRes = verifyDocumentClaimsBeforeExport({ doc: cleanDoc, sourceFacts: [] });
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.code).toBe('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
  });
});

describe('LR-05 computeKeywordCoverage exact labels', () => {
  it('returns exact "N of M" using whole-token matching and "No requirements available" when empty', () => {
    const visible = 'Scaled Go backend APIs and Kubernetes clusters; led go-to-market reviews in React.';
    const cov = computeKeywordCoverage(visible, [
      'Go', 'Kubernetes', 'go', 'Rust', 'Kafka', 'Redis', 'C', 'Terraform', 'AWS', 'gRPC', 'ClickHouse',
    ]);
    expect(cov.matchedTerms).toEqual(['Go', 'Kubernetes']);
    expect(cov.missingTerms).toEqual(['Rust', 'Kafka', 'Redis', 'C', 'Terraform', 'AWS', 'gRPC', 'ClickHouse']);
    expect(cov.matchedCount).toBe(2);
    expect(cov.totalCount).toBe(10);
    expect(cov.label).toBe('2 of 10');

    const gtmOnly = computeKeywordCoverage('Led go-to-market strategy and partnerships.', ['Go']);
    expect(gtmOnly.matchedCount).toBe(0);
    expect(gtmOnly.label).toBe('0 of 1');

    const empty = computeKeywordCoverage(visible, []);
    expect(empty).toEqual({
      matchedTerms: [],
      missingTerms: [],
      matchedCount: 0,
      totalCount: 0,
      label: 'No requirements available',
    });

    const evalRes = evaluateCompiledCvAts(buildSampleCvCompilerInput('apac_metrics_a4'), {
      matchedKeywords: ['Go', 'Kubernetes'],
      missingKeywords: ['Rust', 'Kafka'],
    });
    expect(evalRes.keywordCoverage?.label).toBe('2 of 4');
    expect(evalRes.parseQualityLabel).toBe('Pre-export structure OK');
  });
});
