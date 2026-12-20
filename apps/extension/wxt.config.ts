import { defineConfig, type UserConfig } from 'wxt';
import {
  DEFAULT_APP_ORIGINS,
  DEFAULT_TARGET_ORIGINS,
  normalizeExactOrigin,
  toMatchPattern,
} from './lib/quick-fill-origins';

function parseConfiguredAppOrigins(env: Record<string, string | undefined>): string[] {
  const out = new Set<string>(DEFAULT_APP_ORIGINS);
  const raw = env.VITE_JA_WEB_ORIGIN;
  if (raw) {
    const normalized = normalizeExactOrigin(raw, false);
    if (normalized) out.add(normalized);
  }
  return [...out];
}

function parseLoopbackTestOrigins(envValue: string | undefined): string[] {
  if (!envValue) return [];
  const out: string[] = [];
  for (const part of envValue.split(',')) {
    try {
      const parsed = new URL(part.trim());
      if (parsed.username || parsed.password || parsed.protocol !== 'http:') continue;
      if (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') {
        out.push(parsed.origin);
      }
    } catch {
      /* ignore invalid test origin */
    }
  }
  return out;
}

export function resolveBuildOrigins(
  mode: string,
  env: Record<string, string | undefined> = process.env,
): {
  appOrigins: string[];
  targetOrigins: string[];
  allowLoopbackHttp: boolean;
} {
  const appOrigins = new Set<string>(parseConfiguredAppOrigins(env));
  const targetOrigins = new Set<string>(DEFAULT_TARGET_ORIGINS);
  const allowTest =
    (mode === 'test' || mode === 'development') && env.JA_EXT_ALLOW_TEST_ORIGINS === '1';
  if (allowTest) {
    for (const o of parseLoopbackTestOrigins(env.JA_EXT_TEST_APP_ORIGINS)) appOrigins.add(o);
    for (const o of parseLoopbackTestOrigins(env.JA_EXT_TEST_TARGET_ORIGINS)) targetOrigins.add(o);
  }
  return {
    appOrigins: [...appOrigins],
    targetOrigins: [...targetOrigins],
    allowLoopbackHttp: allowTest,
  };
}

function applyManifestOrigins(
  mode: string,
  env: Record<string, string | undefined>,
  manifest: {
    optional_host_permissions?: string[];
    host_permissions?: string[];
    content_scripts?: Array<{ js?: string[]; matches?: string[] }>;
  },
): void {
  const active = resolveBuildOrigins(mode, env);
  const activeAppPatterns = active.appOrigins.map(toMatchPattern);
  const activeTargetPatterns = active.targetOrigins.map(toMatchPattern);
  delete manifest.optional_host_permissions;
  manifest.host_permissions = [...new Set([...activeAppPatterns, ...activeTargetPatterns])];
  if (Array.isArray(manifest.content_scripts)) {
    manifest.content_scripts = manifest.content_scripts.map((entry) => {
      const js = entry.js ?? [];
      if (js.some((p) => p.includes('app-relay'))) return { ...entry, matches: activeAppPatterns };
      if (js.some((p) => p.includes('ashby'))) return { ...entry, matches: activeTargetPatterns };
      return entry;
    });
  }
}

export function createWxtConfig(
  mode = 'production',
  env: Record<string, string | undefined> = process.env,
): UserConfig {
  const resolved = resolveBuildOrigins(mode, env);
  const hostPermissions = [...new Set([...resolved.appOrigins, ...resolved.targetOrigins].map(toMatchPattern))];
  return {
    manifest: {
      name: 'JobsAutopilot',
      icons: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' },
      permissions: ['storage', 'activeTab', 'sidePanel'],
      host_permissions: hostPermissions,
      content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" },
    },
    vite: (viteEnv) => {
      const active = resolveBuildOrigins(viteEnv.mode, env);
      return {
        define: {
          __JA_ALLOWED_APP_ORIGINS__: JSON.stringify(active.appOrigins),
          __JA_ALLOWED_TARGET_ORIGINS__: JSON.stringify(active.targetOrigins),
          __JA_ALLOW_LOOPBACK_HTTP__: JSON.stringify(active.allowLoopbackHttp),
        },
      };
    },
    hooks: {
      'build:manifestGenerated': (wxt, manifest) => applyManifestOrigins(wxt.config.mode, env, manifest),
    },
  };
}

export default defineConfig(createWxtConfig('production'));
