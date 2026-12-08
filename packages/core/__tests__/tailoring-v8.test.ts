import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OPENROUTER_FALLBACK_MODEL,
  OPENROUTER_PRIMARY_MODEL,
  clearBulletPolishCache,
  overlayToRestitchedPacket,
  polishOverlayWithFactLock,
  resolvePageDensityV2,
  restitchCvForJob,
  restitchCvForJobV2,
  verifyBulletFactsV2,
  type BatchedPolishFn,
} from '../src/tailoring';
import type { PortalJob } from '../src/types/autopilot';
import { upgradeBaseCvToV2 } from '../src/types/cv-canonical';

function exp(i: number, bullets: string[]) {
  return { id: `e${i}`, roleTitle: 'Database Administrator', company: `Bank${i}`, period: `20${10 + i}–20${11 + i}`, location: 'London', bullets };
}
function cv(n: number, headline = 'Senior Database Administrator') {
  return upgradeBaseCvToV2({
    fullName: 'Sam Doe', headline, location: 'London, UK', summary: 'DBA with Oracle and SQL Server experience.',
    skills: ['Oracle', 'SQL Server', 'PostgreSQL', 'Backup'], education: 'BSc', languages: ['English'],
    experiences: Array.from({ length: n }, (_, i) => exp(i, [
      'Tuned Oracle databases cutting query time by 40%.', 'Managed SQL Server backup and recovery for 120 instances.',
      'Migrated PostgreSQL clusters with zero downtime.', 'Automated patching across estate.', 'Documented runbooks for on-call.',
    ])),
    sourceFileName: 'x.pdf', updatedAt: '2026-01-01T00:00:00Z',
  });
}
const job = {
  id: 'j1', title: 'DBA', company: 'Acme', location: 'London', countryCode: 'GB', workMode: 'hybrid', salaryLabel: '', salaryMinUsd: 0,
  atsProvider: 'Ashby', directAutoApplySupported: true, hasCaptchaOrLoginWall: false, visaFriendly: true, verifiedActive: true,
  postedAgo: '1h', matchedLoopId: 'l1', matchScore: 90, matchReasons: [], requiredSkills: ['Oracle', 'PostgreSQL'],
  descriptionSummary: 'Oracle DBA', sourceUrl: 'https://x.y', status: 'discovered',
} as PortalJob;

describe('V8-06 overlay', () => {
  beforeEach(() => { clearBulletPolishCache(); delete process.env.OPENROUTER_API_KEY; });

  it('keeps every role and every bullet in full_unabridged, domain preserved', () => {
    const base = cv(5);
    const o = restitchCvForJobV2(base, job, { pageDensity: 'full_unabridged' });
    expect(o.experiences).toHaveLength(5);
    for (const e of o.experiences) expect(e.bullets.filter((b) => b.visible)).toHaveLength(5);
    expect(overlayToRestitchedPacket(o).bulletDiffs).toHaveLength(25);
    expect(o.tailoredHeadline).not.toMatch(/AI Platform Engineer/);
    expect(o.tailoredSummary).not.toMatch(/production AI systems/i);
  });

  it('compact trims bullets but never roles', () => {
    const o = restitchCvForJobV2(cv(5), job, { pageDensity: '1_page_compact' });
    expect(o.experiences).toHaveLength(5);
  });

  it('auto density', () => {
    expect(resolvePageDensityV2(cv(4), 'auto')).toBe('2_page_balanced');
    expect(resolvePageDensityV2(cv(1), 'auto')).toBe('1_page_compact');
  });

  it('legacy restitchCvForJob still exported', () => { expect(typeof restitchCvForJob).toBe('function'); });
});

describe('verifyBulletFactsV2', () => {
  it('rejects ungrounded numbers and tools, accepts grounded', () => {
    const o = 'Tuned Oracle databases cutting query time by 40%.';
    expect(verifyBulletFactsV2(o, 'Tuned Oracle databases cutting query time by 90%.', ['Oracle'], o).passed).toBe(false);
    expect(verifyBulletFactsV2(o, 'Tuned Oracle databases and Kubernetes, cutting query time by 40%.', ['Oracle'], o).passed).toBe(false);
    expect(verifyBulletFactsV2(o, 'Tuned Oracle databases, cutting query time by 40%.', ['Oracle'], o).passed).toBe(true);
  });
});

describe('batched polish', () => {
  beforeEach(() => { clearBulletPolishCache(); delete process.env.OPENROUTER_API_KEY; });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('falls back deterministically without API key', async () => {
    const r = await polishOverlayWithFactLock({ baseCvV2: cv(2), job });
    expect(r.providerUsed).toBe('deterministic');
    expect(r.overlay.experiences).toHaveLength(2);
  });

  it('one batch call, cached, reverts ungrounded polish', async () => {
    let calls = 0;
    const fn: BatchedPolishFn = async (a) => {
      calls += 1;
      return a.bullets.map((i, k) => ({
        highlightId: i.highlightId,
        polishedText: k === 0
          ? `${i.originalBullet} using Kubernetes`
          : k === 1
            ? i.originalBullet.replace(/\.$/, '')
            : i.originalBullet,
      }));
    };
    const base = cv(2);
    const a = await polishOverlayWithFactLock({ baseCvV2: base, job }, { batchPolishFn: fn });
    const b = await polishOverlayWithFactLock({ baseCvV2: base, job }, { batchPolishFn: fn });
    expect(calls).toBe(1);
    expect(a.cacheHit).toBe(false);
    expect(a.revertedCount).toBe(1);
    expect(a.polishedCount).toBe(1);
    expect(b.cacheHit).toBe(true);
    expect(b.polishedCount).toBe(a.polishedCount);
    expect(b.revertedCount).toBe(a.revertedCount);
    const allPolished = b.overlay.experiences.flatMap((e) => e.bullets.map((x) => x.polishedText)).join(' ');
    expect(allPolished).not.toContain('Kubernetes');
  });

  it('caches even when all bullets in batch are reverted', async () => {
    let calls = 0;
    const fn: BatchedPolishFn = async (a) => {
      calls += 1;
      return a.bullets.map((i) => ({ highlightId: i.highlightId, polishedText: `${i.originalBullet} with Rust [...]` }));
    };
    const base = cv(1);
    const a = await polishOverlayWithFactLock({ baseCvV2: base, job }, { batchPolishFn: fn });
    const b = await polishOverlayWithFactLock({ baseCvV2: base, job }, { batchPolishFn: fn });
    expect(calls).toBe(1);
    expect(a.revertedCount).toBe(5);
    expect(a.polishedCount).toBe(0);
    expect(b.cacheHit).toBe(true);
  });

  it('falls back from OpenRouter primary to fallback model and then deterministic on failure', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-openrouter-key');
    const seenModels: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { model?: string; messages?: Array<{ content?: string }> };
      seenModels.push(body.model ?? '');
      if (body.model === OPENROUTER_PRIMARY_MODEL) {
        return new Response('rate limited', { status: 429 });
      }
      const userMsg = body.messages?.[1]?.content ?? '';
      const batchMarker = 'BULLETS_BATCH:\n';
      const rawBatch = userMsg.slice(userMsg.indexOf(batchMarker) + batchMarker.length);
      const items = JSON.parse(rawBatch) as Array<{ highlightId: string; originalBullet: string }>;
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ bullets: items.map((i) => ({ highlightId: i.highlightId, polishedText: i.originalBullet })) }) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }));

    const base = cv(1);
    const first = await polishOverlayWithFactLock({ baseCvV2: base, job });
    expect(seenModels).toEqual([OPENROUTER_PRIMARY_MODEL, OPENROUTER_FALLBACK_MODEL]);
    expect(first.providerUsed).toBe('openrouter_fallback');

    const cached = await polishOverlayWithFactLock({ baseCvV2: base, job });
    expect(cached.cacheHit).toBe(true);
    expect(seenModels).toHaveLength(2);

    clearBulletPolishCache();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })));
    const fallbackDet = await polishOverlayWithFactLock({ baseCvV2: base, job });
    expect(fallbackDet.mode).toBe('deterministic_verified');
    expect(fallbackDet.providerUsed).toBe('deterministic');
  });
});
