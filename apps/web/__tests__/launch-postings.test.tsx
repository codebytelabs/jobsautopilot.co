import {
  groupRankedJobs,
  rankAndGroupJobs,
  scoreJobAgainstLoop,
} from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { computeKeywordCoverage, evaluateCompiledCvAts, buildScreeningAnswers, restitchCvForJob } from '@ja/core/tailoring';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AutopilotKpiStrip } from '../src/components/autopilot/autopilot-kpi-strip';
import { LoopCard } from '../src/components/autopilot/loop-card';
import { AutopilotProvider } from '../src/lib/autopilot/autopilot-provider';
import { buildImportedPortalJob, findDuplicatePortalJob } from '../src/lib/autopilot/job-import';
import { createCleanWorkspaceState } from '../src/lib/autopilot/seed-state';
import { buildCompilerBundle, computeV2RestitchBundle, extractKeywordCoverage } from '../src/components/cv-studio/studio-derived';
import { buildLiveJobsRefreshKey } from '../src/lib/autopilot/use-live-jobs';
import { buildDto, inferWorkMode, inferWorkModeEvidence } from '../src/lib/jobs/live-normalize';
import {
  canonicalizePostingUrl,
  computePostingKey,
  isWithinFreshnessWindow,
  parseAshbyWorkMode,
  preferTrustedJobRecord,
} from '../src/lib/jobs/posting-evidence';

function makeCv(skills: string[] = ['Kubernetes', 'AWS', 'Terraform', 'Go']): BaseCvProfile {
  return {
    fullName: 'Priya Nair',
    headline: 'Senior Platform Engineer',
    location: 'Singapore',
    email: 'priya@example.com',
    summary: 'Platform engineer building Kubernetes clusters across AWS regions.',
    skills,
    education: 'B.Eng.',
    languages: ['English'],
    experiences: [{
      id: 'exp-1',
      roleTitle: 'Senior Platform Engineer',
      company: 'Horizon Cloud',
      period: '2021 — Present',
      location: 'Singapore',
      bullets: ['Operated Kubernetes clusters across 3 AWS regions.'],
    }],
    sourceFileName: 'priya.pdf',
    updatedAt: '2026-12-20T00:00:00.000Z',
  };
}

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-sg',
    name: 'Senior Platform Engineer',
    roleTitles: ['Senior Platform Engineer', 'Infrastructure Engineer'],
    targetCountries: ['SG', 'WORLDWIDE_REMOTE'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 140000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'copilot',
    dreamThreshold: 90,
    dailyLimit: 5,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Kubernetes', 'AWS'],
    accentAngle: '',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    ...overrides,
  };
}

function makeJob(id: string, overrides: Partial<PortalJob> = {}): PortalJob {
  return {
    id,
    title: 'Platform Engineer',
    company: 'Cloudflare',
    location: 'Singapore',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: 'Not listed',
    salaryMinUsd: 0,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: false,
    verifiedActive: false,
    postedAgo: '1h ago',
    matchedLoopId: 'loop-sg',
    matchScore: 0,
    matchReasons: [],
    requiredSkills: ['Kubernetes', 'AWS', 'Terraform'],
    descriptionSummary: 'Scale Kubernetes and AWS infrastructure.',
    sourceUrl: `https://boards.greenhouse.io/cloudflare/jobs/${id}`,
    status: 'discovered',
    posting: {
      sourceKind: 'official_ats',
      postingKey: `greenhouse:cloudflare:${id}`,
      applyUrl: `https://boards.greenhouse.io/cloudflare/jobs/${id}`,
      checkedAt: '2026-12-20T10:00:00.000Z',
      publication: 'listed',
      workMode: 'hybrid',
      countryCodes: ['SG'],
      remoteEligibility: { kind: 'unknown', countryCodes: [] },
      sponsorship: 'unknown',
      salary: null,
      publishedAt: '2026-12-20T09:00:00.000Z',
    },
    ...overrides,
  };
}

describe('LR-02 Posting evidence, dedup & deterministic ranking', () => {
  it('treats Ashby workplaceType authoritatively instead of collapsing hybrid into remote', () => {
    expect(parseAshbyWorkMode('Hybrid')).toBe('hybrid');
    expect(parseAshbyWorkMode('OnSite')).toBe('onsite');
    expect(parseAshbyWorkMode('Remote')).toBe('remote');
    expect(parseAshbyWorkMode(undefined)).toBe('unknown');
  });

  it('dedups Greenhouse aliases & strips tracking params while keeping distinct requisitions separate', () => {
    const k1 = computePostingKey({ url: 'https://boards.greenhouse.io/cloudflare/jobs/101?utm_source=linkedin&gh_src=abc' });
    const k2 = computePostingKey({ url: 'https://job-boards.eu.greenhouse.io/cloudflare/jobs/101?ref=feed' });
    const k3 = computePostingKey({ url: 'https://boards.greenhouse.io/cloudflare/jobs/102' });
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
    expect(canonicalizePostingUrl('https://jobs.lever.co/acme/xyz/apply?utm_medium=email')).toBe('https://jobs.lever.co/acme/xyz');

    const official = makeJob('101');
    const pasted = makeJob('101-pasted', {
      posting: { ...official.posting!, sourceKind: 'pasted' },
    });
    expect(preferTrustedJobRecord(official, pasted)).toBe(official);
    expect(preferTrustedJobRecord(pasted, official)).toBe(official);
  });

  it('prevents Paste-JD from inheriting salary, sponsorship, listed status, or loop skills', () => {
    const ws = createCleanWorkspaceState(makeCv(), [makeLoop({ visaSponsorshipNeeded: true, minSalaryUsd: 180000 })]);
    const built = buildImportedPortalJob(ws, {
      url: '',
      title: 'Staff Systems Engineer',
      company: 'TestCorp',
      location: '',
      loopId: 'loop-sg',
      description: 'Build distributed services in Rust and Nix.',
    });
    expect(built.directAutoApplySupported).toBe(false);
    expect(built.verifiedActive).toBe(false);
    expect(built.visaFriendly).toBe(false);
    expect(built.salaryMinUsd).toBe(0);
    expect(built.salaryLabel).toBe('Not listed');
    expect(built.posting?.sourceKind).toBe('pasted');
    expect(built.posting?.publication).toBe('unknown');
    expect(built.posting?.salary).toBeNull();
    expect(built.posting?.sponsorship).toBe('unknown');
    expect(built.requiredSkills).not.toContain('Kubernetes');
    expect(findDuplicatePortalJob([built], { url: '', title: 'Staff Systems Engineer', company: 'TestCorp', location: '', loopId: 'loop-sg', description: 'Build distributed services in Rust and Nix.' })?.id).toBe(built.id);
    expect(findDuplicatePortalJob([built], { url: '', title: 'Staff Systems Engineer', company: 'TestCorp', location: 'London', loopId: 'loop-sg', description: 'Different market posting.' })).toBeUndefined();
  });

  it('groups Target fit -> Needs review -> Outside targets with worldwide vs restricted remote and deterministic ties', () => {
    const cv = makeCv();
    const loop = makeLoop({ targetCountries: ['SG', 'WORLDWIDE_REMOTE'], workModes: ['remote', 'hybrid'] });
    const sgHybrid = makeJob('sg-1');
    const worldwide = makeJob('ww-1', {
      countryCode: 'REMOTE',
      workMode: 'remote',
      location: 'Remote (Worldwide)',
      posting: { ...sgHybrid.posting!, postingKey: 'greenhouse:cf:ww-1', workMode: 'remote', countryCodes: [], remoteEligibility: { kind: 'worldwide', countryCodes: [] } },
    });
    const usOnlyRemote = makeJob('us-rem', {
      countryCode: 'US',
      workMode: 'remote',
      location: 'Remote (US only)',
      posting: { ...sgHybrid.posting!, postingKey: 'greenhouse:cf:us-rem', workMode: 'remote', countryCodes: ['US'], remoteEligibility: { kind: 'restricted', countryCodes: ['US'] } },
    });
    const unknownMode = makeJob('unk-1', {
      posting: { ...sgHybrid.posting!, postingKey: 'greenhouse:cf:unk-1', workMode: 'unknown', countryCodes: ['SG'] },
    });

    const ranked = rankAndGroupJobs({ baseCv: cv, loops: [loop], jobs: [usOnlyRemote, unknownMode, worldwide, sgHybrid] });
    const grouped = groupRankedJobs(ranked);
    expect(grouped.target_fit.map((e) => e.job.id)).toEqual(expect.arrayContaining(['sg-1', 'ww-1']));
    expect(grouped.needs_review.map((e) => e.job.id)).toContain('unk-1');
    expect(grouped.outside_targets.map((e) => e.job.id)).toContain('us-rem');
    expect(ranked[0]?.postingKey).toBe(rankAndGroupJobs({ baseCv: cv, loops: [loop], jobs: [sgHybrid, worldwide, unknownMode, usOnlyRemote] })[0]?.postingKey);
  });

  it('caps scores at <= 79 when exactly 2 skills match or requirements are missing, and updates refresh key on region changes', () => {
    const cv = makeCv(['Kubernetes', 'AWS', 'Terraform', 'Go']);
    const loop = makeLoop();
    const twoSkills = scoreJobAgainstLoop(cv, loop, makeJob('two', { requiredSkills: ['Kubernetes', 'AWS', 'Rust', 'Nix'] }));
    expect(twoSkills.score).toBeLessThanOrEqual(79);
    const noReqs = scoreJobAgainstLoop(cv, loop, makeJob('none', { requiredSkills: [] }));
    expect(noReqs.score).toBeLessThanOrEqual(79);

    const kA = buildLiveJobsRefreshKey(createCleanWorkspaceState(cv, [makeLoop({ targetCountries: ['SG'] })]));
    const kB = buildLiveJobsRefreshKey(createCleanWorkspaceState(cv, [makeLoop({ targetCountries: ['JP'] })]));
    expect(kA).not.toBe(kB);

    const now = Date.parse('2026-12-20T10:10:00.000Z');
    expect(isWithinFreshnessWindow('2026-12-20T10:00:00.000Z', now)).toBe(true);
    expect(isWithinFreshnessWindow('2026-12-20T09:40:00.000Z', now)).toBe(false);
  });
});

describe('UAT-4 Honest denominators, workMode parsing & counter sync', () => {
  it('extracts Juniper/Cisco/DWDM & requirement acronyms and caps 2/5 match at <= 58 with 2 of 5 coverage', () => {
    const cv = makeCv(['Python', 'Linux']);
    const loop = makeLoop({ name: 'Network Operations Engineer', roleTitles: ['Network Operations Engineer'], highlightedSkills: ['Python', 'Linux'] });
    const ws = createCleanWorkspaceState(cv, [loop]);
    const jd = 'Requirements:\n- Experience with Juniper, Cisco, DWDM, Python, and Linux\n- Certifications: CCNP or JNCIE preferred across APAC/EMEA USD SLA B2B SaaS.';
    const built = buildImportedPortalJob(ws, { url: '', title: 'Network Operations Engineer', company: 'Cloudflare', location: 'Singapore', loopId: loop.id, description: jd });
    expect(built.requiredSkills).toEqual(expect.arrayContaining(['Juniper', 'Cisco', 'DWDM', 'Python', 'Linux', 'CCNP', 'JNCIE']));
    for (const stop of ['APAC', 'EMEA', 'USD', 'SLA', 'B2B', 'SAAS', 'SaaS']) expect(built.requiredSkills).not.toContain(stop);

    const fiveCore = { ...built, requiredSkills: ['Juniper', 'Cisco', 'DWDM', 'Python', 'Linux'] };
    const cov = computeKeywordCoverage(cv.skills.join(', '), fiveCore.requiredSkills);
    expect(cov.label).toBe('2 of 5');
    expect(cov.missingTerms).toEqual(expect.arrayContaining(['Juniper', 'Cisco', 'DWDM']));

    const scored = scoreJobAgainstLoop(cv, loop, fiveCore);
    expect(scored.score).toBeLessThanOrEqual(58);
    expect(scored.reasons[1]).toContain('2 of 5 verified skills');
  });

  it('classifies pasted Singapore onsite JD as onsite and ignores hybrid cloud / remote troubleshooting false positives', () => {
    const ws = createCleanWorkspaceState(makeCv(), [makeLoop()]);
    const onsite = buildImportedPortalJob(ws, {
      url: '', title: 'Network Engineer', company: 'SingTel', location: '', loopId: 'loop-sg',
      description: 'Singapore (Onsite). Work in our Singapore office alongside remote teams with occasional remote troubleshooting.',
    });
    expect(onsite.workMode).toBe('onsite');
    expect(onsite.posting?.workMode).toBe('onsite');

    const cfDto = buildDto({
      provider: 'Greenhouse', company: 'Cloudflare', externalId: 'cf-999', title: 'Network Operations Engineer',
      location: 'Singapore / Sydney', url: 'https://boards.greenhouse.io/cloudflare/jobs/999',
      text: 'Operate our global hybrid cloud network and fiber backbone.', postedAt: '2026-12-20T09:00:00.000Z',
      workplaceHint: '', now: Date.parse('2026-12-20T10:00:00.000Z'),
    });
    expect(cfDto?.workMode).not.toBe('hybrid');
    expect(cfDto?.posting?.workMode).toBe('unknown');
    expect(inferWorkMode('Singapore / Sydney', 'hybrid cloud network')).not.toBe('hybrid');
    expect(inferWorkModeEvidence('Singapore; Sydney', '')).toBe('unknown');
  });

  it('infers SG countryCode, Singapore (Onsite) label, SG attestation trigger, and identical ATS score across panels', () => {
    const cv = makeCv(['Python', 'Linux']);
    const loop = makeLoop({ name: 'Network Operations Engineer', roleTitles: ['Network Operations Engineer'], highlightedSkills: ['Python', 'Linux'] });
    const vault = {
      ...DEFAULT_ANSWER_VAULT,
      workAuthByCountry: {
        SG: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-19T00:00:00.000Z' },
      },
    };
    const ws = createCleanWorkspaceState(cv, [loop]);
    const built = buildImportedPortalJob(ws, {
      url: '',
      title: 'Optical Network Engineer',
      company: 'SingTel',
      location: '',
      loopId: loop.id,
      description: 'Singapore (Onsite). Work in our Singapore office operating optical networks with Juniper, Cisco, DWDM, BGP, Python, Linux.',
    });
    expect(built.countryCode).toBe('SG');
    expect(built.posting?.countryCodes).toEqual(['SG']);
    expect(built.workMode).toBe('onsite');
    expect(built.posting?.workMode).toBe('onsite');
    expect(built.posting?.remoteEligibility).toEqual({ kind: 'unknown', countryCodes: [] });
    expect(built.location).toBe('Singapore (Onsite)');

    const answers = buildScreeningAnswers({ baseCv: cv, loop, job: built, vault });
    const visaQa = answers.find((q) => q.id.startsWith('qa-visa::'));
    expect(visaQa?.answer).toContain('Draft from your SG attestation');
    expect(visaQa?.answer).toContain('authorized to work in SG');
    expect(visaQa?.answer).toContain('does not require sponsorship in SG');

    const packet = restitchCvForJob(cv, loop, built, { vault });
    const { baseline } = computeV2RestitchBundle(cv, loop, built, 'auto', vault);
    const { matchedKeywords, missingKeywords } = extractKeywordCoverage(cv, baseline, built);
    const studio = buildCompilerBundle(cv, loop, baseline, built, 'auto', 'classic_engineering', vault, 'auto', { matchedKeywords, missingKeywords });
    expect(studio.atsReport.score).toBe(packet.atsCompatibilityScore);
    expect(baseline.atsCompatibilityScore).toBe(packet.atsCompatibilityScore);

    const proseOnly = buildImportedPortalJob(ws, {
      url: '', title: 'Systems Engineer', company: 'Acme', location: '', loopId: loop.id,
      description: 'Build IT systems with NO downtime and USER ID authentication.',
    });
    expect(proseOnly.countryCode).toBe('WW');
    expect(proseOnly.posting?.countryCodes).toEqual([]);
  });

  it('keeps KPI Jobs Matched and LoopCard Matched synced strictly to state.jobs', async () => {
    const loop = makeLoop({ stats: { matchedCount: 10, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 } });
    const jobs = [1, 2, 3, 4, 5, 6].map((n) => makeJob(`j-${n}`, { matchedLoopId: loop.id }));
    const ws = { ...createCleanWorkspaceState(makeCv(), [loop]), jobs };
    window.localStorage.setItem('ja_autopilot_v2_state', JSON.stringify(ws));
    render(
      <AutopilotProvider>
        <AutopilotKpiStrip />
        <LoopCard loop={loop} />
      </AutopilotProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText('Jobs Matched').parentElement).toHaveTextContent('6');
    });
    expect(screen.getByText('Matched').parentElement).toHaveTextContent('6');
    window.localStorage.clear();
  });
});
