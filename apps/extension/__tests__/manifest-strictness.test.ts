/* eslint-disable no-restricted-imports */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
/* eslint-enable no-restricted-imports */
import { afterEach, describe, expect, it } from 'vitest';
import { createWxtConfig } from '../wxt.config';

const origEnv = { ...process.env };

afterEach(() => {
  process.env = { ...origEnv };
});

function resolveConfig(mode: string) {
  return createWxtConfig(mode, process.env);
}

describe('LR-06 manifest strictness', () => {
  it('release build restricts hosts to exact app origins + Ashby with zero <all_urls> or optional hosts', () => {
    process.env.JA_EXT_ALLOW_TEST_ORIGINS = '1';
    process.env.JA_EXT_TEST_APP_ORIGINS = 'http://127.0.0.1:3000';
    process.env.JA_EXT_TEST_TARGET_ORIGINS = 'http://localhost:4100';

    const cfg = resolveConfig('production');
    const manifest = cfg.manifest as {
      host_permissions: string[];
      optional_host_permissions?: string[];
      permissions: string[];
    };
    expect(manifest.optional_host_permissions).toBeUndefined();
    expect(manifest.host_permissions).not.toContain('<all_urls>');
    expect(manifest.host_permissions).toContain('https://jobs.ashbyhq.com/*');
    expect(manifest.host_permissions).toContain('https://jobsautopilot.co/*');
    expect(manifest.host_permissions).not.toContain('https://boards.greenhouse.io/*');
    expect(manifest.host_permissions).not.toContain('https://jobs.lever.co/*');
    expect(manifest.host_permissions.join(' ')).not.toContain('127.0.0.1');
    expect(manifest.host_permissions.join(' ')).not.toContain('localhost');
  });

  it('test-mode override accepts only strict loopback origins and rejects non-loopback HTTP', () => {
    process.env.JA_EXT_ALLOW_TEST_ORIGINS = '1';
    process.env.JA_EXT_TEST_APP_ORIGINS = 'http://127.0.0.1:3005,http://evil.example:80';
    process.env.JA_EXT_TEST_TARGET_ORIGINS = 'http://localhost:4010,https://*';

    const cfg = resolveConfig('test');
    const manifest = cfg.manifest as { host_permissions: string[] };
    expect(manifest.host_permissions).toContain('http://127.0.0.1:3005/*');
    expect(manifest.host_permissions).toContain('http://localhost:4010/*');
    expect(manifest.host_permissions.join(' ')).not.toContain('evil.example');
    expect(manifest.host_permissions.join(' ')).not.toContain('https://*');
  });

  it('replaces stub <all_urls> content.ts with dedicated app-relay and ashby entrypoints', () => {
    const extRoot = join(import.meta.dirname, '..');
    expect(existsSync(join(extRoot, 'entrypoints/content.ts'))).toBe(false);
    const appRelay = readFileSync(join(extRoot, 'entrypoints/app-relay.content.ts'), 'utf8');
    const ashby = readFileSync(join(extRoot, 'entrypoints/ashby.content.ts'), 'utf8');
    expect(appRelay).not.toContain('<all_urls>');
    expect(ashby).not.toContain('<all_urls>');
    expect(ashby).toContain('https://jobs.ashbyhq.com/*');
  });
});
