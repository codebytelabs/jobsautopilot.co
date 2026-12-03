import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const BANNED_PACKAGES = [
  'pymupdf',
  'fitz',
  'open-resume',
  'skyvern',
  'paradedb',
  'pg_search',
  'inngest',
  'marker-pdf',
  'plasmo',
  'litellm',
  'simplifyjobs',
];

const NODE_BUILTINS = [
  'fs',
  'fs/promises',
  'path',
  'crypto',
  'child_process',
  'os',
  'http',
  'https',
  'net',
  'tls',
  'stream',
  'buffer',
  'url',
  'util',
  'zlib',
  'node:fs',
  'node:fs/promises',
  'node:path',
  'node:crypto',
  'node:child_process',
  'node:os',
  'node:http',
  'node:https',
  'node:net',
  'node:tls',
  'node:stream',
  'node:buffer',
  'node:url',
  'node:util',
  'node:zlib',
];

function restrictImports(paths, patterns = []) {
  return {
    'no-restricted-imports': [
      'error',
      {
        paths: [...BANNED_PACKAGES, ...paths].map((name) => ({
          name,
          message: `Import '${name}' is forbidden by JobsAutopilot package boundary policy.`,
        })),
        patterns,
      },
    ],
  };
}

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/.venv/**',
      '**/.wxt/**',
      '**/.output/**',
      '**/dist/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/*.config.mjs',
      '**/vitest.config.ts',
      '**/.stylelintrc.cjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.es2023,
      },
    },
    rules: {
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      ...restrictImports([]),
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: [
      'packages/core/src/index.ts',
      'packages/core/src/types/**/*.ts',
      'packages/core/src/country/**/*.ts',
      'packages/core/src/jobs/**/*.ts',
      'packages/core/src/scoring/**/*.ts',
      'packages/core/src/tailoring/**/*.ts',
    ],
    rules: restrictImports(
      [...NODE_BUILTINS, '@ja/db', '@ja/ui', '@ja/ai', 'next', 'react', 'react-dom', 'drizzle-orm', 'postgres', 'pg'],
      [
        { group: ['apps/*', '@ja/core/server/*', 'next/*'], message: 'Browser-safe @ja/core subpaths cannot import server/UI/app modules.' },
      ],
    ),
  },
  {
    files: [
      'packages/core/src/docx/**/*.ts',
      'packages/core/src/workflows/**/*.ts',
      'packages/core/src/storage/**/*.ts',
      'packages/core/src/telemetry/**/*.ts',
    ],
    rules: restrictImports(
      ['@ja/db', '@ja/ui', '@ja/ai', 'next', 'react', 'react-dom'],
      [{ group: ['apps/*', 'next/*'], message: '@ja/core/server/* cannot import apps, db, ui, ai, or Next/React.' }],
    ),
  },
  {
    files: ['packages/country-packs/src/**/*.ts'],
    rules: restrictImports(
      ['@ja/db', '@ja/ui', '@ja/ai', 'http', 'https', 'node:http', 'node:https'],
      [{ group: ['apps/*', '@ja/core/server/*'], message: 'packages/country-packs must remain pure.' }],
    ),
  },
  {
    files: ['packages/db/src/**/*.ts'],
    rules: restrictImports(
      ['@ja/ui', '@ja/ai', '@ja/country-packs'],
      [{ group: ['apps/*', '@ja/core/server/*'], message: 'packages/db can only import @ja/core/types.' }],
    ),
  },
  {
    files: ['packages/ai/src/**/*.ts'],
    rules: restrictImports(
      ['@ja/ui', '@ja/db', 'drizzle-orm', 'postgres', 'pg'],
      [{ group: ['apps/*'], message: 'packages/ai must not query Drizzle/PG directly.' }],
    ),
  },
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: restrictImports(
      [...NODE_BUILTINS, '@ja/db', '@ja/ai', 'drizzle-orm', 'postgres', 'pg'],
      [{ group: ['apps/*', '@ja/core/server/*'], message: 'packages/ui cannot import server/DB/AI modules.' }],
    ),
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: restrictImports(
      ['@ja/extension'],
      [{ group: ['apps/extension/*'], message: 'apps/web cannot import apps/extension.' }],
    ),
  },
  {
    files: ['apps/web/src/components/**/*.{ts,tsx}', 'apps/web/src/hooks/**/*.{ts,tsx}'],
    rules: restrictImports(
      ['@ja/db'],
      [{ group: ['@ja/core/server/*'], message: 'Client components/hooks cannot import @ja/core/server/* or @ja/db.' }],
    ),
  },
  {
    files: ['apps/extension/**/*.{ts,tsx}'],
    rules: restrictImports(
      [...NODE_BUILTINS, '@ja/db', '@ja/ai', '@ja/web'],
      [{ group: ['apps/web/*', '@ja/core/server/*'], message: 'apps/extension can only use browser-safe @ja/core and @ja/ui.' }],
    ),
  },
  {
    files: ['services/email-worker/src/**/*.ts'],
    rules: restrictImports(
      ['fs', 'node:fs', '@ja/db', '@ja/ui', '@ja/ai'],
      [{ group: ['apps/*', '@ja/core/server/*'], message: 'email-worker can only import @ja/core/types.' }],
    ),
  },
  {
    files: ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: {
      'max-lines-per-function': 'off',
    },
  },
);
