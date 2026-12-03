import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

const ROOT_DIR = process.cwd();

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

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.venv',
  '.next',
  '.turbo',
  '.wxt',
  '.output',
  'dist',
  'coverage',
  'playwright-report',
  'Docs',
  'graphify-out',
  'gates',
  '__pycache__',
]);

const BANNED_TOKEN_REGEX = new RegExp(
  `(^|[^a-z0-9_-])(${BANNED_PACKAGES.join('|')})([^a-z0-9_-]|$)`,
  'i',
);

function isTargetDependencyFile(filePath) {
  const name = basename(filePath);
  return (
    name === 'package.json' ||
    name === 'pnpm-lock.yaml' ||
    name === 'pyproject.toml' ||
    name === 'uv.lock' ||
    name === 'Dockerfile' ||
    name.startsWith('Dockerfile.')
  );
}

function collectFiles(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    if (IGNORED_DIRS.has(entry)) continue;
    const fullPath = join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      collectFiles(fullPath, results);
    } else if (isTargetDependencyFile(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function scanFile(filePath) {
  const relPath = relative(ROOT_DIR, filePath);
  const content = readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const hits = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('//')) continue;
    const match = BANNED_TOKEN_REGEX.exec(line);
    if (match) {
      hits.push({
        file: relPath,
        line: i + 1,
        token: match[2],
        snippet: trimmed.slice(0, 120),
      });
    }
  }
  return hits;
}

function main() {
  const files = collectFiles(ROOT_DIR);
  const violations = files.flatMap((file) => scanFile(file));

  if (violations.length > 0) {
    console.error(`BANNED_DEPS: ${violations.length} violation(s) found:`);
    for (const v of violations) {
      console.error(`  - ${v.file}:${v.line} [${v.token}] -> ${v.snippet}`);
    }
    process.exit(1);
  }

  console.log(`BANNED_DEPS: 0 (scanned ${files.length} dependency/container manifests)`);
}

main();
