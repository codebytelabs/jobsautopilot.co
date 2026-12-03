import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT_DIR = process.cwd();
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
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
]);

const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.py', '.css']);
const MAX_SOURCE_LINES = 300;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (IGNORED_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, out);
    } else if (CODE_EXTS.has(extname(full))) {
      out.push(full);
    }
  }
  return out;
}

function checkExtensionSubmitGate(violations) {
  const extFiles = walk(join(ROOT_DIR, 'apps/extension'));
  const submitCallRe = /\.(submit|requestSubmit)\s*\(/;
  const clickCallRe = /\.click\s*\(/;
  const submitHintRe = /(submit|apply|btn-submit|button\[type=['"]?submit|input\[type=['"]?submit|confirm[-_]?apply)/i;

  for (const file of extFiles) {
    const rel = relative(ROOT_DIR, file);
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? '';
      if (submitCallRe.test(line)) {
        violations.push(`${rel}:${i + 1} Forbidden form .submit()/.requestSubmit() in extension`);
      }
      if (clickCallRe.test(line)) {
        const windowText = lines.slice(Math.max(0, i - 2), Math.min(lines.length, i + 2)).join(' ');
        if (submitHintRe.test(windowText)) {
          violations.push(`${rel}:${i + 1} Forbidden .click() near submit/apply selector`);
        }
      }
    }
  }
}

function checkPlatformRedLines(violations) {
  const targets = [
    ...walk(join(ROOT_DIR, 'services')),
    ...walk(join(ROOT_DIR, 'apps/extension')),
  ];
  const linkedinRe = /(linkedin\.com\/jobs|voyager\/api|\bli_at\b)/i;
  const singpassAutomateRe =
    /(singpass|corppass).*(login|auth|fill|click|submit|token|qr|cookie|session|automate)|(login|auth|fill|click|submit|token|qr|cookie|session|automate).*(singpass|corppass)/i;

  for (const file of targets) {
    const rel = relative(ROOT_DIR, file);
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? '';
      if (linkedinRe.test(line)) {
        violations.push(`${rel}:${i + 1} Forbidden LinkedIn scraping reference`);
      }
      if (singpassAutomateRe.test(line) && !line.trim().startsWith('//') && !line.trim().startsWith('#')) {
        violations.push(`${rel}:${i + 1} Forbidden Singpass/Corppass automation logic`);
      }
    }
  }
}

function checkLineBudgetAndStubs(violations) {
  const sourceRoots = [
    join(ROOT_DIR, 'apps'),
    join(ROOT_DIR, 'packages'),
    join(ROOT_DIR, 'services'),
  ];
  const stubRe = /\b(TODO|FIXME|TBD|XXX)\b|raise\s+NotImplementedError|throw\s+new\s+Error\s*\(\s*['"]not\s+implemented/i;
  const physicalCssRe = /(^|[;{\s])(margin-left|margin-right|padding-left|padding-right|border-left|border-right|inset-left|inset-right|left|right)\s*:|text-align\s*:\s*(left|right)\b|float\s*:\s*(left|right)\b/i;

  for (const root of sourceRoots) {
    for (const file of walk(root)) {
      const rel = relative(ROOT_DIR, file);
      const lines = readFileSync(file, 'utf8').split(/\r?\n/);
      const isCheckedSource =
        /^apps\/[^/]+\/(src|entrypoints|lib|adapters|ui)\//.test(rel) ||
        /^packages\/[^/]+\/src\//.test(rel) ||
        /^services\/[^/]+\/(app|src)\//.test(rel);

      if (isCheckedSource && lines.length > MAX_SOURCE_LINES) {
        violations.push(`${rel} exceeds ${MAX_SOURCE_LINES} lines (${lines.length} lines)`);
      }

      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i] ?? '';
        if (stubRe.test(line)) {
          violations.push(`${rel}:${i + 1} Stub/placeholder marker found: ${line.trim().slice(0, 80)}`);
        }
        if (extname(file) === '.css' && !line.trim().startsWith('/*') && physicalCssRe.test(line)) {
          violations.push(`${rel}:${i + 1} Physical CSS direction property forbidden: ${line.trim().slice(0, 80)}`);
        }
      }
    }
  }
}

function main() {
  const violations = [];
  checkExtensionSubmitGate(violations);
  checkPlatformRedLines(violations);
  checkLineBudgetAndStubs(violations);

  if (violations.length > 0) {
    console.error(`INVARIANTS: FAIL (${violations.length} violation(s))`);
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log('INVARIANTS: PASS');
}

main();
