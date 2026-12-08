import { describe, expect, it } from 'vitest';
import {
  AutopilotWorkspaceStateSchema,
  BaseCvProfileSchema,
  CvProfileV2Schema,
  createEmptyCvProfileV2,
  projectV2ToLegacyBaseCv,
  upgradeBaseCvToV2,
  type BaseCvProfile,
  type CvProfileV2,
} from '../src/types/index';

function buildRichCvV2(): CvProfileV2 {
  return {
    schemaVersion: '2.0',
    identity: {
      fullName: 'Dr. Elena Rostova',
      headline: 'Principal Distributed Systems & AI Infrastructure Architect',
      location: { city: 'Zurich', region: 'ZH', country: 'Switzerland', raw: 'Zurich, ZH, Switzerland' },
      workAuthorization: 'Swiss C Permit / EU Blue Card',
    },
    contact: {
      email: 'elena@rostova.dev',
      phone: '+41 44 555 0199',
      links: [
        { id: 'l1', label: 'LinkedIn', kind: 'linkedin', url: 'https://linkedin.com/in/elena' },
        { id: 'l2', label: 'GitHub', kind: 'github', url: 'https://github.com/elena' },
        { id: 'l3', label: 'Site', kind: 'portfolio', url: 'https://rostova.dev' },
        { id: 'l4', label: 'Scholar', kind: 'scholar', url: 'https://scholar.google.com/elena' },
        { id: 'l5', label: 'X', kind: 'x', url: 'https://x.com/elena' },
        { id: 'l6', label: 'ORCID', kind: 'other', url: 'https://orcid.org/0000-0001' },
      ],
    },
    summary: '12+ years building fault-tolerant consensus engines, inference clusters, and developer platforms.',
    skillCategories: [
      { id: 'sc1', category: 'Languages', items: ['Rust', 'TypeScript', 'Go', 'SQL'] },
      { id: 'sc2', category: 'Infrastructure', items: ['PostgreSQL', 'Kubernetes', 'Rust'] },
    ],
    experiences: [
      {
        id: 'exp_1',
        roleTitle: 'Principal Systems Architect',
        company: 'Helvetia Cloud',
        startDate: '2022-01',
        endDate: 'Present',
        isCurrent: true,
        periodRaw: 'Jan 2022 - Present',
        location: 'Zurich, Switzerland',
        employmentType: 'Full-time',
        companySummary: 'Multi-region sovereign cloud platform serving European financial institutions.',
        highlights: [
          { id: 'h1', text: 'Cut cross-AZ Raft consensus tail latency by 48% at 120k req/s.', category: 'Performance', sourceBlockId: 'blk_10' },
          { id: 'h2', text: 'Led 18 engineers across storage and control-plane squads.' },
        ],
        subProjects: [
          { id: 'sp1', name: 'Project Mercury', role: 'Lead Architect', period: '2023 - 2024', bullets: ['Designed zero-downtime Postgres shard rebalancing across 3 regions.'] },
        ],
      },
    ],
    education: [
      { id: 'edu_1', institution: 'ETH Zurich', degree: 'Ph.D.', fieldOfStudy: 'Computer Science', location: 'Zurich', startDate: '2011', endDate: '2015', gpa: '5.8/6.0', highlights: ['Thesis on Byzantine fault-tolerant state replication.'] },
    ],
    certifications: [
      { id: 'cert_1', name: 'Certified Kubernetes Security Specialist', issuer: 'CNCF', date: '2024-05', credentialId: 'CKS-9981', url: 'https://cncf.io/verify/CKS-9981' },
    ],
    projects: [
      { id: 'proj_1', name: 'raft-rs-lite', role: 'Maintainer', date: '2024', url: 'https://github.com/elena/raft-rs-lite', highlights: ['4.2k GitHub stars; deterministic simulation test suite.'] },
    ],
    awards: [{ id: 'aw_1', title: 'EuroSys Best Paper Award', issuer: 'ACM SIGOPS', date: '2021', summary: 'Recognized for verifiable replication protocols.' }],
    languages: [
      { id: 'lang_1', name: 'English', proficiency: 'Native' },
      { id: 'lang_2', name: 'German', proficiency: 'C1' },
    ],
    publications: [{ id: 'pub_1', title: 'Deterministic Consensus Under Asymmetric Partitions', venue: 'EuroSys', date: '2021', authors: 'E. Rostova, M. Weber', url: 'https://dl.acm.org/example' }],
    customSections: [
      { id: 'cs_1', title: 'Advisory & Open Source', items: [{ id: 'csi_1', heading: 'Technical Advisor', subheading: 'AlpineDB', date: '2023 - Present', text: 'Advising storage engine team on MVCC garbage collection.' }] },
    ],
    extractionAudit: {
      sourceFileName: 'elena-rostova-cv.pdf',
      tierUsed: 'tier2',
      rawWordCount: 840,
      mappedWordCount: 825,
      coverageRatio: 0.982,
      unmappedBlocks: [{ id: 'ub_1', text: 'References available upon request.', guessedSection: 'footer' }],
      warnings: [],
    },
  };
}

function buildLegacyBaseCv(): BaseCvProfile {
  return {
    fullName: 'Amina Al-Mansoor',
    headline: 'Staff Distributed Systems Engineer',
    location: 'Austin, TX, US',
    email: 'amina@example.com',
    phone: '+1 512 555 0100',
    linkedinUrl: 'https://linkedin.com/in/amina',
    githubUrl: 'https://github.com/amina',
    portfolioUrl: 'https://amina.dev',
    summary: 'Built resilient PostgreSQL and TypeScript workflow platforms at scale.',
    skills: ['TypeScript', 'PostgreSQL', 'Go'],
    education: 'B.Eng Computer Engineering, NUS',
    languages: ['English', 'German (B2)'],
    experiences: [
      {
        id: 'exp_1',
        roleTitle: 'Senior Platform Engineer',
        company: 'Meridian Pay',
        period: '2022 - Present',
        location: 'Singapore',
        bullets: [
          'Reduced PostgreSQL p99 checkout latency by 34% via partial indexes.',
          'Owned multi-region failover automation across 4 clusters.',
          'Mentored 6 backend engineers across core payments.',
          'Introduced contract testing across 14 microservices.',
        ],
      },
    ],
    sourceFileName: 'amina-base-cv.pdf',
    updatedAt: '2026-12-03T10:00:00Z',
  };
}

describe('@ja/core CvProfileV2 canonical contract & adapters', () => {
  it('validates a full CvProfileV2 payload and createEmptyCvProfileV2', () => {
    const rich = CvProfileV2Schema.parse(buildRichCvV2());
    expect(rich.schemaVersion).toBe('2.0');
    expect(rich.contact.links).toHaveLength(6);
    expect(rich.experiences[0]?.subProjects).toHaveLength(1);
    expect(rich.publications).toHaveLength(1);
    expect(rich.customSections).toHaveLength(1);

    const empty = CvProfileV2Schema.parse(createEmptyCvProfileV2('blank.pdf'));
    expect(empty.extractionAudit.sourceFileName).toBe('blank.pdf');
    expect(empty.extractionAudit.tierUsed).toBe('manual');
  });

  it('rejects invalid schemaVersion, tierUsed, and out-of-range coverageRatio', () => {
    const base = buildRichCvV2();
    expect(CvProfileV2Schema.safeParse({ ...base, schemaVersion: '1.0' }).success).toBe(false);
    expect(CvProfileV2Schema.safeParse({ ...base, extractionAudit: { ...base.extractionAudit, tierUsed: 'tier3' } }).success).toBe(false);
    expect(CvProfileV2Schema.safeParse({ ...base, extractionAudit: { ...base.extractionAudit, coverageRatio: 1.2 } }).success).toBe(false);
  });

  it('supports unlimited roles and unlimited bullets with zero artificial caps', () => {
    const base = buildRichCvV2();
    const manyExperiences = Array.from({ length: 10 }, (_, rIdx) => ({
      id: `role_${rIdx + 1}`,
      roleTitle: `Engineer ${rIdx + 1}`,
      company: `Company ${rIdx + 1}`,
      startDate: `${2015 + rIdx}-01`,
      endDate: `${2016 + rIdx}-01`,
      isCurrent: rIdx === 9,
      periodRaw: `${2015 + rIdx} - ${2016 + rIdx}`,
      location: 'Remote',
      employmentType: 'Full-time',
      companySummary: '',
      highlights: Array.from({ length: 12 }, (__, bIdx) => ({
        id: `role_${rIdx + 1}_b_${bIdx + 1}`,
        text: `Delivered milestone ${bIdx + 1} for role ${rIdx + 1}.`,
      })),
    }));

    const parsed = CvProfileV2Schema.parse({ ...base, experiences: manyExperiences });
    expect(parsed.experiences).toHaveLength(10);
    expect(parsed.experiences[9]?.highlights).toHaveLength(12);

    const legacy = projectV2ToLegacyBaseCv(parsed, '2026-12-08T00:00:00Z');
    expect(legacy.experiences).toHaveLength(10);
    expect(legacy.experiences[9]?.bullets).toHaveLength(12);
    expect(upgradeBaseCvToV2(legacy).experiences).toHaveLength(10);
  });

  it('upgrades legacy BaseCvProfile to CvProfileV2 without losing fields', () => {
    const legacy = buildLegacyBaseCv();
    const v2 = upgradeBaseCvToV2(legacy);

    expect(CvProfileV2Schema.parse(v2)).toEqual(v2);
    expect(v2.identity.fullName).toBe(legacy.fullName);
    expect(v2.identity.location).toEqual({ city: 'Austin', region: 'TX', country: 'US', raw: 'Austin, TX, US' });
    expect(v2.contact.email).toBe('amina@example.com');
    expect(v2.contact.phone).toBe('+1 512 555 0100');
    expect(v2.contact.links.map((l) => l.kind)).toEqual(['linkedin', 'github', 'portfolio']);
    expect(v2.skillCategories[0]?.items).toEqual(['TypeScript', 'PostgreSQL', 'Go']);
    expect(v2.experiences[0]?.highlights).toHaveLength(4);
    expect(v2.experiences[0]?.isCurrent).toBe(true);
    expect(v2.languages).toEqual([{ id: 'lang_1', name: 'English' }, { id: 'lang_2', name: 'German', proficiency: 'B2' }]);
    expect(v2.education[0]?.institution).toBe('B.Eng Computer Engineering, NUS');
  });

  it('projects CvProfileV2 to legacy BaseCvProfile and round-trips losslessly', () => {
    const v2 = buildRichCvV2();
    const legacy: BaseCvProfile = projectV2ToLegacyBaseCv(v2, '2026-12-08T12:00:00Z');
    const parsedLegacy = BaseCvProfileSchema.parse(legacy);

    expect(parsedLegacy.v2).toEqual(v2);
    expect(parsedLegacy.skills).toEqual(['Rust', 'TypeScript', 'Go', 'SQL', 'PostgreSQL', 'Kubernetes']);
    expect(parsedLegacy.experiences[0]?.bullets).toHaveLength(3);
    expect(parsedLegacy.linkedinUrl).toBe('https://linkedin.com/in/elena');
    expect(upgradeBaseCvToV2(parsedLegacy)).toEqual(v2);
  });

  it('keeps legacy->v2->legacy fields intact and handles sparse V2 experiences safely', () => {
    const legacy = buildLegacyBaseCv();
    const backToLegacy = projectV2ToLegacyBaseCv(upgradeBaseCvToV2(legacy), legacy.updatedAt);
    expect({ ...backToLegacy, v2: undefined }).toEqual({ ...legacy, v2: undefined });

    const sparseV2: CvProfileV2 = {
      ...createEmptyCvProfileV2('sparse.pdf'),
      experiences: [
        { id: 'exp_sparse', roleTitle: '', company: '', startDate: '', endDate: '', isCurrent: false, periodRaw: '', location: '', employmentType: '', companySummary: '', highlights: [] },
      ],
    };
    const projectedSparse = BaseCvProfileSchema.parse(projectV2ToLegacyBaseCv(sparseV2));
    expect(projectedSparse.experiences[0]?.bullets.length).toBeGreaterThanOrEqual(1);
    expect(upgradeBaseCvToV2(projectedSparse)).toEqual(sparseV2);
  });

  it('remains 100% compatible with AutopilotWorkspaceStateSchema with or without v2', () => {
    const baseWorkspace = {
      loops: [],
      jobs: [],
      applications: [],
      activityFeed: [],
      settings: {
        masterAutopilotEnabled: true,
        dailyApplicationCap: 15,
        dreamRoleThreshold: 92,
        holdDreamRolesForReview: true,
        pauseOnCaptchaOrLogin: true,
        preferVisaSponsors: true,
        blockedCompanies: [],
        inboundTrackingEmail: '',
        onboardingCompleted: true,
        lastCycleAtLabel: 'Just now',
      },
    };
    expect(AutopilotWorkspaceStateSchema.parse({ ...baseWorkspace, baseCv: buildLegacyBaseCv() }).baseCv.v2).toBeUndefined();
    expect(AutopilotWorkspaceStateSchema.parse({ ...baseWorkspace, baseCv: projectV2ToLegacyBaseCv(buildRichCvV2()) }).baseCv.v2?.schemaVersion).toBe('2.0');
  });
});
