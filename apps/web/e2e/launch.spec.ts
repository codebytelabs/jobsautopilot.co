import { expect, test, type Browser, type Page, type Route } from '@playwright/test';

const FIXED_NOW = new Date('2026-12-20T10:00:00.000Z');
const STORAGE_KEY = 'ja_autopilot_v2_state';
const QUICK_FILL_ENABLED = process.env.LAUNCH_QUICK_FILL === '1';

const SYNTHETIC_CANDIDATE = {
  fullName: 'Priya Nair',
  email: 'priya.nair@example.com',
  headline: 'Senior Backend Engineer',
  location: 'Singapore',
  skills: 'Go, PostgreSQL, TypeScript',
  achievement: 'Reduced query latency by 32% on checkout API.',
};

const SYNTHETIC_LIVE_JOBS_RESPONSE = {
  ok: true,
  fetchedAt: FIXED_NOW.toISOString(),
  boards: [{ company: 'FixtureTech', ok: true, count: 2 }],
  jobs: [
    {
      id: 'fixture-sg-remote',
      title: 'Senior Backend Engineer',
      company: 'FixtureTech',
      location: 'Singapore (Remote)',
      countryCode: 'SG',
      workMode: 'remote',
      atsProvider: 'Ashby',
      sourceUrl: 'https://jobs.ashbyhq.example/fixturetech/sg-backend',
      summary: 'Build reliable Go and PostgreSQL services for APAC payments.',
      skills: ['Go', 'PostgreSQL'],
      visaFriendly: false,
      postedAgo: '1d ago',
      isFresh: true,
    },
    {
      id: 'fixture-us-only',
      title: 'Staff Platform Engineer',
      company: 'FixtureTech',
      location: 'United States (Remote)',
      countryCode: 'US',
      workMode: 'remote',
      atsProvider: 'Ashby',
      sourceUrl: 'https://jobs.ashbyhq.example/fixturetech/us-platform',
      summary: 'Maintain TypeScript developer tooling. US work authorization required.',
      skills: ['TypeScript'],
      visaFriendly: false,
      postedAgo: '2d ago',
      isFresh: true,
    },
  ],
  totalCatalogBoards: 1,
  freshCount: 2,
  staleFilteredCount: 0,
  maxAgeDays: 45,
};

async function installOfflineFixtures(page: Page): Promise<string[]> {
  const blockedExternal: string[] = [];
  await page.clock.install({ time: FIXED_NOW });
  await page.route('**/*', async (route: Route) => {
    const url = new URL(route.request().url());
    const isLocal = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
    if (!isLocal) {
      blockedExternal.push(route.request().url());
      await route.abort('blockedbyclient');
      return;
    }
    if (url.pathname === '/api/public/jobs/live') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_LIVE_JOBS_RESPONSE),
      });
      return;
    }
    await route.continue();
  });
  return blockedExternal;
}

async function seedLegacyWorkspace(page: Page, fullName: string, email: string): Promise<void> {
  const payload = {
    schemaVersion: 2,
    masterEnabled: false,
    inboundTrackingEmail: '',
    baseCv: {
      fullName,
      headline: 'Staff Systems Engineer',
      location: 'Singapore',
      email,
      summary: 'Built payment APIs in Go and PostgreSQL.',
      skills: ['Go', 'PostgreSQL'],
      education: 'B.Eng Computer Science',
      languages: ['English'],
      experiences: [
        {
          id: 'exp-1',
          roleTitle: 'Staff Systems Engineer',
          company: 'Fixture Systems',
          period: '2022 - Present',
          location: 'Singapore',
          bullets: ['Cut p95 API latency by 28% across checkout workers.'],
        },
      ],
      sourceFileName: 'fixture_legacy_cv.txt',
      updatedAt: FIXED_NOW.toISOString(),
    },
    loops: [],
    jobs: [],
    applications: [],
    activity: [],
    settings: {
      autoApplyThreshold: 80,
      dreamRoleThreshold: 92,
      dailyCap: 10,
      excludedCompanies: [],
      requireVisaMatch: false,
      activeArchetypeId: 'apac_sg_a4',
      cvTheme: 'classic',
    },
    autoAppliedCount: 0,
    lastCycleAt: null,
  };
  await page.addInitScript(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: STORAGE_KEY, value: payload },
  );
}

test.describe('Launch-readiness guided pilot harness (LR-07)', () => {
  test('validates empty Step 1 and saves synthetic manual profile without external requests', async ({ page }) => {
    const blockedExternal = await installOfflineFixtures(page);
    await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: 'Quick manual form' }).click();
    await page.getByRole('button', { name: /continue/i }).click();

    await expect(page.locator('#manual-name-err')).toBeVisible();
    await expect(page.locator('#manual-email-err')).toBeVisible();

    await page.locator('#manual-full-name').fill(SYNTHETIC_CANDIDATE.fullName);
    await page.locator('#manual-email').fill(SYNTHETIC_CANDIDATE.email);
    await page.locator('#manual-role').fill(SYNTHETIC_CANDIDATE.headline);
    await page.locator('#manual-location').fill(SYNTHETIC_CANDIDATE.location);
    await page.locator('#manual-skills').fill(SYNTHETIC_CANDIDATE.skills);
    await page.locator('#manual-achievement').fill(SYNTHETIC_CANDIDATE.achievement);

    await page.getByRole('button', { name: 'Apply quick profile' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Applied' })).toBeVisible();

    // Note (LR-01..04): after LR-01/LR-04 land, assert packet-prepared state and
    // explicit "Did you submit this application on the employer’s site?" dialog copy.
    expect(blockedExternal).toEqual([]);
  });

  test('isolates two incognito workspaces and preserves upgraded genuinely named Alex Rivera', async ({ browser }: { browser: Browser }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    try {
      const pageA = await ctxA.newPage();
      const pageB = await ctxB.newPage();
      await installOfflineFixtures(pageA);
      await installOfflineFixtures(pageB);
      await seedLegacyWorkspace(pageA, 'Alex Rivera', 'alex.rivera@example.com');

      await pageA.goto('/applications', { waitUntil: 'domcontentloaded' });
      await pageB.goto('/applications', { waitUntil: 'domcontentloaded' });

      const storedA = await pageA.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);
      const storedB = await pageB.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);

      expect(storedA).toContain('Alex Rivera');
      expect(storedB ?? '').not.toContain('Alex Rivera');

      // Note (LR-01): after LR-01 lands, also assert GET /api/v1/applications returns 410
      // and legacy unverified submitted rows show "Submission unverified".
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('keeps header overflow-free and Beta Feedback clear on mobile and desktop viewports', async ({ page }) => {
    await installOfflineFixtures(page);

    for (const vp of [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/billing', { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `horizontal overflow on /billing at ${vp.width}x${vp.height}`).toBe(false);

      const feedbackBtn = page.getByRole('button', { name: 'Beta Feedback' });
      if (vp.width < 768) {
        await expect(feedbackBtn).toBeHidden();
      } else {
        await expect(feedbackBtn).toBeVisible();
        const fbBox = await feedbackBtn.boundingBox();
        const planButtons = page.getByRole('button', { name: /choose plan/i });
        const count = await planButtons.count();
        for (let i = 0; i < count; i += 1) {
          const btnBox = await planButtons.nth(i).boundingBox();
          if (!fbBox || !btnBox) continue;
          const overlaps =
            fbBox.x < btnBox.x + btnBox.width &&
            fbBox.x + fbBox.width > btnBox.x &&
            fbBox.y < btnBox.y + btnBox.height &&
            fbBox.y + fbBox.height > btnBox.y;
          expect(overlaps, `Beta Feedback overlaps Choose plan button ${i} at ${vp.width}x${vp.height}`).toBe(false);
        }
      }
    }
  });

  test('supports keyboard open and Escape close on Beta Feedback dialog', async ({ page }) => {
    await installOfflineFixtures(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/billing', { waitUntil: 'domcontentloaded' });

    const trigger = page.getByRole('button', { name: 'Beta Feedback' });
    await trigger.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Note (LR-07): once focus-return ref is wired in BetaFeedbackWidget / LR-01 shared
    // submission confirmation dialog, assert `await expect(trigger).toBeFocused()`.
  });

  test('Quick-Fill opt-in Ashby pilot gate (gated behind LAUNCH_QUICK_FILL=1)', async ({ page }) => {
    test.skip(!QUICK_FILL_ENABLED, 'Quick-Fill pilot disabled unless LAUNCH_QUICK_FILL=1');
    await installOfflineFixtures(page);
    await page.goto('/jobs', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toBeVisible();
    // LR-06 wires the unpacked WXT extension bundle against a local Ashby fixture origin.
  });
});
