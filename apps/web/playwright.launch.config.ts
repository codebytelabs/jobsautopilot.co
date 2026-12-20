import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.LAUNCH_BASE_URL ?? 'http://127.0.0.1:3100';
const USE_LOCAL_SERVER = !process.env.LAUNCH_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  testMatch: /launch\.spec\.ts/,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report/launch' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
    ignoreHTTPSErrors: false,
  },
  ...(USE_LOCAL_SERVER
    ? {
        webServer: {
          command: 'pnpm exec next start -H 127.0.0.1 -p 3100',
          url: `${BASE_URL}/`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }
    : {}),
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } },
    },
  ],
});
