import { describe, expect, it } from 'vitest';
import { classifyRoleFamily, scoreJobAgainstLoop } from '../src/scoring/loop-matcher';
import { buildSampleCvCompilerInput, evaluateCompiledCvAts } from '../src/tailoring/ats-verifier';
import { AutopilotWorkspaceStateSchema, PortalJobSchema, type BaseCvProfile, type PortalJob, type ProfileLoop } from '../src/types/autopilot';

function makeInfraCv(): BaseCvProfile {
  return {
    fullName: 'Arjun Mehta',
    headline: 'Senior Infrastructure Engineer',
    location: 'Singapore',
    summary: 'Infrastructure engineer focused on Kubernetes, AWS, Terraform, Python, Go, and PostgreSQL reliability.',
    skills: ['Kubernetes', 'AWS', 'Terraform', 'Python', 'Go', 'PostgreSQL'],
    education: 'B.Eng. Computer Engineering',
    languages: ['English'],
    experiences: [{
      id: 'exp-1',
      roleTitle: 'Senior Infrastructure Engineer',
      company: 'Meridian Cloud',
      period: '2021 — Present',
      location: 'Singapore',
      bullets: ['Operated Kubernetes clusters across 3 AWS regions serving 200M requests/day at 99.98% uptime.'],
    }],
    sourceFileName: 'arjun_mehta.pdf',
    updatedAt: '2026-12-20T00:00:00.000Z',
  };
}

function makeInfraLoop(): ProfileLoop {
  return {
    id: 'loop-infra',
    name: 'Senior Infrastructure Engineer',
    roleTitles: ['Senior Infrastructure Engineer', 'Staff SRE', 'Platform Engineer'],
    targetCountries: ['SG', 'US', 'Remote'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 135000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'copilot',
    dreamThreshold: 88,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Kubernetes', 'AWS', 'Terraform', 'Go'],
    accentAngle: 'Infrastructure and reliability',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function makeJob(partial: Pick<PortalJob, 'id' | 'title' | 'company' | 'requiredSkills' | 'descriptionSummary'>): PortalJob {
  return {
    ...partial,
    location: 'Singapore / Remote',
    countryCode: 'SG',
    workMode: 'remote',
    salaryLabel: 'SGD 180,000',
    salaryMinUsd: 140000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '1h ago',
    matchedLoopId: 'loop-infra',
    matchScore: 0,
    matchReasons: [],
    sourceUrl: `https://example.com/jobs/${partial.id}`,
    status: 'discovered',
  };
}

describe('V15-03 role-family-aware match scoring', () => {
  it('classifies Buddy QA role titles into accurate role families', () => {
    expect(classifyRoleFamily('AI Support Engineer')).toBe('support_cs');
    expect(classifyRoleFamily('Internal Communications Lead')).toBe('comms_marketing');
    expect(classifyRoleFamily('Analog Design Engineer')).toBe('hardware_analog');
    expect(classifyRoleFamily('Cloudflare Network Operations')).toBe('infra_sre_platform');
    expect(classifyRoleFamily('Notion Infra Security')).toBe('security');
    expect(classifyRoleFamily('OpenAI Distributed Systems Reliability')).toBe('infra_sre_platform');
  });

  it('ranks infra/security/SRE roles above mismatched support, comms, and analog roles and enforces caps', () => {
    const cv = makeInfraCv();
    const loop = makeInfraLoop();
    const jobs = [
      makeJob({ id: 'support', title: 'AI Support Engineer', company: 'HelpAI', requiredSkills: ['Python', 'Zendesk', 'SQL', 'APIs'], descriptionSummary: 'Handle customer support tickets and Kubernetes troubleshooting.' }),
      makeJob({ id: 'comms', title: 'Internal Communications Lead', company: 'Acme', requiredSkills: ['Internal Comms', 'Writing', 'Change Management'], descriptionSummary: 'Lead internal communications across engineering platform teams.' }),
      makeJob({ id: 'analog', title: 'Analog Design Engineer', company: 'SiliconCo', requiredSkills: ['Verilog', 'SPICE', 'PCB', 'Python'], descriptionSummary: 'Design analog circuits and silicon blocks.' }),
      makeJob({ id: 'cloudflare', title: 'Network Operations Engineer', company: 'Cloudflare', requiredSkills: ['Linux', 'Networking', 'Go', 'Kubernetes', 'Python'], descriptionSummary: 'Run global network operations and edge reliability.' }),
      makeJob({ id: 'notion', title: 'Infra Security Engineer', company: 'Notion', requiredSkills: ['AWS', 'Kubernetes', 'Terraform', 'IAM', 'Go'], descriptionSummary: 'Secure cloud infrastructure and Kubernetes clusters.' }),
      makeJob({ id: 'openai', title: 'Distributed Systems Reliability Engineer', company: 'OpenAI', requiredSkills: ['Go', 'Kubernetes', 'Python', 'PostgreSQL', 'Terraform'], descriptionSummary: 'Scale distributed systems reliability for production workloads.' }),
    ];

    const ranked = jobs
      .map((job) => ({ job, result: scoreJobAgainstLoop(cv, loop, job) }))
      .sort((a, b) => b.result.score - a.result.score);

    const topIds = ranked.slice(0, 3).map((item) => item.job.id);
    expect(topIds).toContain('cloudflare');
    expect(topIds).toContain('notion');
    expect(topIds).toContain('openai');

    for (const id of ['support', 'comms', 'analog']) {
      const entry = ranked.find((item) => item.job.id === id)!;
      expect(entry.result.score).toBeLessThanOrEqual(45);
      expect(entry.result.reasons[0]).toMatch(/Role-family mismatch/i);
    }

    const zeroSkillInfra = scoreJobAgainstLoop(
      cv,
      loop,
      makeJob({ id: 'zero', title: 'Platform Engineer', company: 'BareMetal', requiredSkills: ['Nix', 'eBPF', 'BGP'], descriptionSummary: 'Bare-metal platform engineering.' }),
    );
    expect(zeroSkillInfra.score).toBeLessThanOrEqual(42);

    const oneSkillInfra = scoreJobAgainstLoop(
      cv,
      loop,
      makeJob({ id: 'one', title: 'Senior Infrastructure Engineer', company: 'RustShop', requiredSkills: ['Rust', 'C++', 'ClickHouse', 'Kubernetes'], descriptionSummary: 'Infra systems in Rust and C++.' }),
    );
    expect(oneSkillInfra.score).toBeLessThanOrEqual(58);

    const tpmInfra = scoreJobAgainstLoop(
      cv,
      loop,
      makeJob({ id: 'tpm', title: 'Technical Program Manager, AI Infrastructure & Software Optimization', company: 'OpenAI', requiredSkills: ['Python'], descriptionSummary: 'Coordinate AI infrastructure programs.' }),
    );
    expect(classifyRoleFamily('Technical Program Manager, AI Infrastructure & Software Optimization')).toBe('product_design');
    expect(tpmInfra.score).toBeLessThanOrEqual(45);

    const thinSingleSkillInfra = scoreJobAgainstLoop(
      cv,
      loop,
      makeJob({ id: 'thin', title: 'Senior Infrastructure Engineer', company: 'ThinCo', requiredSkills: ['Python'], descriptionSummary: 'Infrastructure role.' }),
    );
    expect(thinSingleSkillInfra.score).toBeLessThanOrEqual(68);
  });

  it('accepts Paste-JD PortalJobs with empty sourceUrl through PortalJobSchema and workspace schema', () => {
    const pastedJob = { ...makeJob({ id: 'pasted-1', title: 'Principal Infrastructure Engineer', company: 'TestCorp', requiredSkills: ['Rust', 'Kubernetes'], descriptionSummary: 'Pasted JD.' }), sourceUrl: '' };
    expect(PortalJobSchema.safeParse(pastedJob).success).toBe(true);
    expect(AutopilotWorkspaceStateSchema.shape.jobs.safeParse([pastedJob]).success).toBe(true);
  });
});

describe('V15-03 honest ATS keyword coverage scoring', () => {
  it('scores 3/7 matched / 4/7 missing keywords strictly below 85 and reports missing count', () => {
    const base = buildSampleCvCompilerInput('americas_letter');
    const report = evaluateCompiledCvAts(base, {
      matchedKeywords: ['Go', 'Kubernetes', 'PostgreSQL'],
      missingKeywords: ['Rust', 'C++', 'ClickHouse', 'Distributed Systems'],
    });

    expect(report.score).toBeLessThan(85);
    expect(report.score).toBeGreaterThan(0);
    expect(report.matchedKeywordCount).toBe(3);
    expect(report.missingKeywordCount).toBe(4);
    expect(report.totalKeywordCount).toBe(7);

    const coverageCheck = report.checks.find((c) => c.label === 'JD keyword coverage');
    expect(coverageCheck?.ok).toBe(false);
    expect(coverageCheck?.detail).toContain('4/7 JD keywords missing from Base CV');
  });

  it('caps score at <= 94 when any required keyword is missing and reaches 100 when all match', () => {
    const base = buildSampleCvCompilerInput('americas_letter');
    const oneMissing = evaluateCompiledCvAts(base, {
      matchedKeywords: ['A', 'B', 'C', 'D', 'E', 'F'],
      missingKeywords: ['G'],
    });
    expect(oneMissing.score).toBeLessThanOrEqual(94);
    expect(oneMissing.score).toBeLessThan(100);

    const allMatched = evaluateCompiledCvAts(base, {
      matchedKeywords: ['Go', 'Kubernetes', 'PostgreSQL'],
      missingKeywords: [],
    });
    expect(allMatched.score).toBe(100);
    expect(allMatched.checks.find((c) => c.label === 'JD keyword coverage')?.ok).toBe(true);
  });
});
