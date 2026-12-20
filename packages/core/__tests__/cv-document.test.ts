import { describe, expect, it } from 'vitest';
import type { CanonicalArchetypeId } from '../src/country/archetype-resolver';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import { restitchCvForJob } from '../src/tailoring/restitcher';
import { categorizeSkills } from '../src/tailoring/skill-categorizer';
import { BaseCvProfileSchema, type BaseCvProfile, type PortalJob, type ProfileLoop } from '../src/types/autopilot';
import { CvVisualThemeSchema, DEFAULT_ANSWER_VAULT, type AnswerVault, type CvVisualTheme } from '../src/types/studio-v3';

function makeBaseCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Alex Rivera',
    headline: 'Principal Backend & AI Platform Engineer',
    location: 'San Francisco, CA',
    email: 'alex.rivera@example.com',
    phone: '+1 (415) 555-0194',
    linkedinUrl: 'linkedin.com/in/alexrivera',
    githubUrl: 'github.com/alexrivera',
    summary: 'Principal engineer with 7+ years scaling distributed Go/TypeScript payment systems and production RAG pipelines.',
    skills: [
      'Go', 'TypeScript', 'Python', 'Next.js', 'React', 'Node.js',
      'PostgreSQL', 'Kafka', 'Kubernetes', 'Docker', 'AWS', 'Terraform',
      'RAG', 'LLM Evals', 'pgvector', 'Redis', 'gRPC', 'Stripe',
    ],
    education: 'B.S. in Computer Science — UC Berkeley',
    languages: ['English (Native)', 'Spanish (Conversational)'],
    experiences: [{
      id: 'exp-1',
      roleTitle: 'Staff Infrastructure Engineer',
      company: 'PayFlow Systems',
      period: '2023 – Present',
      location: 'San Francisco, CA (Hybrid)',
      bullets: ['Architected Kafka payment pipelines in Go processing 42,000 events/sec at 18ms p99 latency.'],
    }],
    sourceFileName: 'Alex_Rivera_2026.pdf',
    updatedAt: '2026-12-01T09:30:00Z',
    ...overrides,
  };
}

function makeLoop(): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend Engineer',
    roleTitles: ['Senior Backend Engineer'],
    targetCountries: ['US', 'UK'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 165000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'full_autopilot',
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kafka', 'Kubernetes', 'PostgreSQL'],
    accentAngle: 'Distributed Go payment systems and sub-25ms p99 pipelines',
    stats: { matchedCount: 5, restitchedCount: 5, autoAppliedCount: 2, needsActionCount: 0, repliesCount: 0 },
  };
}

function makeJob(): PortalJob {
  return {
    id: 'job-stripe',
    title: 'Staff Infrastructure Engineer',
    company: 'Stripe',
    location: 'San Francisco, CA',
    countryCode: 'US',
    workMode: 'hybrid',
    salaryLabel: '$200k–$240k',
    salaryMinUsd: 200000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '1h ago',
    matchedLoopId: 'loop-backend',
    matchScore: 96,
    matchReasons: ['Matches distributed Go & Kafka'],
    requiredSkills: ['Go', 'Kafka', 'Kubernetes'],
    descriptionSummary: 'Scale payment settlement systems.',
    sourceUrl: 'https://boards.greenhouse.io/stripe/jobs/1',
    status: 'needs_1click',
  };
}

function makeVault(): AnswerVault {
  return {
    ...DEFAULT_ANSWER_VAULT,
    workAuthorizationSummary: 'US Citizen / EU Blue Card',
    requireSponsorshipDefault: true,
    noticePeriodLabel: '2 weeks',
    compensationExpectation: '$220k base + equity',
    cefrLanguagesSummary: 'English C2, German B2',
    optionalNationality: 'United States',
    showPhotoPlaceholder: true,
  };
}

describe('CV-02 themes, contact fields, and clean restitcher summary', () => {
  it('supports all 5 curated CvVisualTheme values', () => {
    const themes: CvVisualTheme[] = [
      'classic_engineering',
      'engineering_ats',
      'harvard_finance',
      'modern_minimal',
      'executive_international',
    ];
    for (const theme of themes) {
      expect(CvVisualThemeSchema.parse(theme)).toBe(theme);
      const doc = buildCanonicalCvDocument({ baseCv: makeBaseCv(), theme });
      expect(doc.theme).toBe(theme);
    }
  });

  it('propagates real contact fields and omits missing fields without fake placeholders', () => {
    const parsed = BaseCvProfileSchema.parse(makeBaseCv());
    expect(parsed.email).toBe('alex.rivera@example.com');
    const fullDoc = buildCanonicalCvDocument({ baseCv: parsed });
    expect(fullDoc.contact.email).toBe('alex.rivera@example.com');
    expect(fullDoc.contact.phone).toBe('+1 (415) 555-0194');
    expect(fullDoc.contact.linkedinUrl).toBe('linkedin.com/in/alexrivera');
    expect(fullDoc.contact.githubUrl).toBe('github.com/alexrivera');

    const minimalDoc = buildCanonicalCvDocument({
      baseCv: makeBaseCv({ email: undefined, phone: '  ', linkedinUrl: undefined, githubUrl: undefined }),
    });
    expect(minimalDoc.contact.email).toBeUndefined();
    expect(minimalDoc.contact.phone).toBeUndefined();
    expect(JSON.stringify(minimalDoc)).not.toContain('candidate@jobsautopilot.co');
    expect(JSON.stringify(minimalDoc)).not.toContain('000-0000');
  });

  it('synthesizes natural restitcher summary and headline with zero prompt metadata leaks', () => {
    const packet = restitchCvForJob(makeBaseCv(), makeLoop(), makeJob());
    expect(packet.tailoredSummary).not.toContain('Tailored for');
    expect(packet.tailoredSummary).not.toContain('Verified strengths');
    expect(packet.tailoredSummary).not.toContain('Stripe');
    expect(packet.tailoredSummary).toContain('Focused on distributed Go payment systems and sub-25ms p99 pipelines.');
    expect(packet.tailoredHeadline).toBe('Senior Backend Engineer · Go · Kafka · Kubernetes');
  });
});

describe('categorizeSkills', () => {
  it('groups flat 18-skill lists into 2-4 crisp labeled categories', () => {
    const groups = categorizeSkills(makeBaseCv().skills);
    expect(groups.length).toBeGreaterThanOrEqual(2);
    expect(groups.length).toBeLessThanOrEqual(4);
    expect(groups.map((g) => g.category)).toContain('Languages');
    expect(groups.map((g) => g.category)).toContain('Infrastructure');
    expect(groups.flatMap((g) => g.skills)).toHaveLength(18);
  });

  it('handles finance and healthcare/ops skills cleanly within 2-4 categories', () => {
    const finance = categorizeSkills(['Financial Modeling', 'DCF', 'LBO', 'M&A', 'SQL', 'Python', 'Excel', 'Bloomberg']);
    expect(finance.length).toBeGreaterThanOrEqual(2);
    expect(finance.length).toBeLessThanOrEqual(4);
    expect(finance.some((g) => g.category === 'Finance & Strategy')).toBe(true);

    const ops = categorizeSkills(['HIPAA', 'EHR', 'Clinical Ops', 'Supply Chain', 'SQL', 'Tableau']);
    expect(ops.length).toBeGreaterThanOrEqual(2);
    expect(ops.length).toBeLessThanOrEqual(4);
    expect(ops.some((g) => g.category === 'Operations & Domain')).toBe(true);
  });
});

describe('buildCanonicalCvDocument regional archetype enforcement', () => {
  const ALL_ARCHETYPES: CanonicalArchetypeId[] = [
    'americas_letter',
    'uk_commonwealth_a4',
    'eu_dach_a4',
    'eu_nordic_benelux_a4',
    'mena_gcc_a4',
    'apac_metrics_a4',
    'oceania_a4',
    'global_universal_a4',
  ];

  it('enforces paperSize, summary visibility, skillsPosition, referees, and zero Compensation leak across all 8 archetypes', () => {
    const baseCv = makeBaseCv();
    const packet = restitchCvForJob(baseCv, makeLoop(), makeJob());
    const vault = makeVault();

    for (const archetype of ALL_ARCHETYPES) {
      const doc = buildCanonicalCvDocument({ baseCv, packet, archetype, vault });
      expect(doc.paperSize).toBe(archetype === 'americas_letter' ? 'letter' : 'A4');
      expect(JSON.stringify(doc)).not.toContain('Compensation:');
      expect(JSON.stringify(doc)).not.toContain('$220k base');
      expect(doc.experiences[0]).toMatchObject({
        roleTitle: 'Staff Infrastructure Engineer',
        company: 'PayFlow Systems',
        location: 'San Francisco, CA (Hybrid)',
        period: '2023 – Present',
      });
    }

    const americas = buildCanonicalCvDocument({ baseCv, packet, archetype: 'americas_letter', vault });
    // LR-05 override: Letter retains grounded summary by default unless user explicitly sets includeSummary: false.
    expect(americas.summary).toBeTruthy();
    expect(americas.complianceItems).toEqual([]);
    expect(americas.showPhotoSlot).toBe(false);

    const dach = buildCanonicalCvDocument({ baseCv, packet, archetype: 'eu_dach_a4', vault });
    expect(dach.skillsPosition).toBe('bottom');
    expect(dach.showPhotoSlot).toBe(true);
    // LR-05: work-rights/visa/comp auto-strips are removed from CV outputs (kept in Answer Vault only).
    expect(dach.complianceItems).toEqual([]);

    const oceania = buildCanonicalCvDocument({ baseCv, packet, archetype: 'oceania_a4', vault });
    expect(oceania.skillsPosition).toBe('bottom');
    expect(oceania.refereesText).toBe('Available upon request.');

    const mena = buildCanonicalCvDocument({ baseCv, packet, archetype: 'mena_gcc_a4', vault });
    expect(mena.rtl).toBe(true);
    expect(mena.complianceItems).toEqual([]);

    const globalDoc = buildCanonicalCvDocument({ baseCv, packet, archetype: 'global_universal_a4', vault });
    expect(globalDoc.paperSize).toBe('A4');
    expect(globalDoc.countryPack).not.toBe('us');
    expect(globalDoc.summaryHeading).toBe('Professional Summary');
  });
});
