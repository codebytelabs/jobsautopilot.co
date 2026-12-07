const NUMBER_RE =
  /(?<![A-Za-z0-9])\d+(?:[.,]\d+)?(?:\+|%|x|k|m|b|ms|s|hrs?|yrs?)?(?![A-Za-z0-9])/gi;
const TOKEN_RE =
  /(?<![A-Za-z0-9+#.])(?:[A-Za-z][A-Za-z0-9+#.-]*|\.[A-Za-z][A-Za-z0-9+#.-]*)(?![A-Za-z0-9+#.])/g;
const BRACKET_TAG_RE = /\[.*?:.*?\]/g;
const ALPHA_WORD_RE = /^[a-z]+$/;
const BANNED_PUFFERY = [
  'world-class', 'best-in-class', 'unparalleled', 'visionary',
  'synergy', 'guru', 'rockstar', 'ninja',
] as const;
const STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'for', 'with', 'on', 'at',
  'by', 'from', 'as', 'across', 'through', 'via', 'into', 'over', 'during',
  'while', 'within',
]);
export const SHORT_TECH_TOKENS: ReadonlySet<string> = new Set([
  'c', 'r', 'go', 'ai', 'ml', 'dl', 'ui', 'ux', 'qa', 'ci', 'cd', 'db', 'os',
  'ip', 'v8', 's3', 'ec2', 'js', 'ts', 'py', 'rb', 'kt', 'rs', 'c#', 'f#',
  'c++', '.net',
]);
export const VERB_SCOPE_RUNGS: Readonly<Record<string, number>> = {
  assisted: 0, supported: 0, helped: 0, shadowed: 0, aided: 0,
  contributed: 1, participated: 1, collaborated: 1, paired: 1,
  maintained: 1, updated: 1, tested: 1,
  built: 2, developed: 2, implemented: 2, engineered: 2, shipped: 2,
  delivered: 2, wrote: 2, created: 2, deployed: 2, automated: 2,
  integrated: 2, migrated: 2, optimized: 2, optimised: 2, reduced: 2,
  cut: 2, improved: 2, scaled: 2,
  owned: 3, designed: 3, architected: 3, authored: 3, established: 3,
  hardened: 3, refactored: 3,
  led: 4, managed: 4, spearheaded: 4, directed: 4, headed: 4, mentored: 4,
  founded: 4, orchestrated: 4, oversaw: 4,
};

export interface FactVerificationResult {
  passed: boolean;
  failures: string[];
}

interface TokenInfo {
  raw: string;
  norm: string;
  isStart: boolean;
}

function checkHyperboleAndBrackets(bullet: string, failures: string[]): void {
  const lowered = bullet.toLowerCase();
  for (const phrase of BANNED_PUFFERY) {
    if (lowered.includes(phrase)) failures.push(phrase);
  }
  for (const match of bullet.matchAll(BRACKET_TAG_RE)) {
    failures.push(`bracket_tag:${match[0]}`);
  }
}

function checkNumbers(bullet: string, citedFacts: readonly string[], failures: string[]): void {
  const factNums = new Set<string>();
  for (const fact of citedFacts) {
    for (const match of fact.matchAll(NUMBER_RE)) {
      factNums.add(match[0].toLowerCase());
    }
  }
  for (const match of bullet.matchAll(NUMBER_RE)) {
    if (!factNums.has(match[0].toLowerCase())) failures.push(match[0]);
  }
}

function tokenizeWithPosition(text: string): TokenInfo[] {
  const tokens: TokenInfo[] = [];
  for (const match of text.matchAll(TOKEN_RE)) {
    const clean = match[0].replace(/[.-]+$/, '');
    const norm = clean.toLowerCase();
    if (!norm) continue;
    const prefix = text.slice(0, match.index ?? 0);
    const isStart = !/[A-Za-z0-9]/.test(prefix) || /[.!?\n]\s*$/.test(prefix);
    tokens.push({ raw: clean, norm, isStart });
  }
  return tokens;
}

function isRegularWord(raw: string, norm: string, isStart: boolean): boolean {
  if (norm.length < 3 || SHORT_TECH_TOKENS.has(norm) || !ALPHA_WORD_RE.test(norm)) return false;
  if (raw === raw.toUpperCase() || (raw.length > 1 && raw.slice(1) !== raw.slice(1).toLowerCase())) {
    return false;
  }
  return !(raw[0] === raw[0]?.toUpperCase() && !isStart);
}

function stemVariants(norm: string): string[] {
  const variants = new Set<string>([norm]);
  if (norm.length < 4 || !ALPHA_WORD_RE.test(norm)) return [...variants];
  if (norm.endsWith('ing') && norm.length > 5) {
    const stem = norm.slice(0, -3);
    variants.add(stem);
    variants.add(`${stem}e`);
  } else if (norm.endsWith('ed') && norm.length > 4) {
    variants.add(norm.slice(0, -2));
    variants.add(norm.slice(0, -1));
  } else if (norm.endsWith('es') && norm.length > 4) {
    variants.add(norm.slice(0, -2));
    variants.add(norm.slice(0, -1));
  } else if (norm.endsWith('s') && !norm.endsWith('ss') && norm.length >= 4) {
    variants.add(norm.slice(0, -1));
  }
  return [...variants];
}

function checkVerbScope(
  bulletTokens: readonly TokenInfo[],
  factTokens: readonly TokenInfo[],
  failures: string[],
): void {
  const factRungs = factTokens
    .map((t) => VERB_SCOPE_RUNGS[t.norm])
    .filter((r): r is number => r !== undefined);
  const maxFactRung = factRungs.length > 0 ? Math.max(...factRungs) : 2;
  let maxBulletRung = -1;
  let worstVerb = '';
  for (const tok of bulletTokens) {
    const rung = VERB_SCOPE_RUNGS[tok.norm];
    if (rung !== undefined && rung > maxBulletRung) {
      maxBulletRung = rung;
      worstVerb = tok.norm;
    }
  }
  if (maxBulletRung > maxFactRung) failures.push(`scope_inflation:${worstVerb}`);
}

function checkTokensAndScope(
  bullet: string,
  citedFacts: readonly string[],
  failures: string[],
): void {
  const factTokens = citedFacts.flatMap((fact) => tokenizeWithPosition(fact));
  const factExact = new Set(factTokens.map((t) => t.norm));
  const factStems = new Set<string>();
  for (const tok of factTokens) {
    if (isRegularWord(tok.raw, tok.norm, tok.isStart)) {
      for (const stem of stemVariants(tok.norm)) factStems.add(stem);
    }
  }
  const bulletTokens = tokenizeWithPosition(bullet);
  for (const tok of bulletTokens) {
    if (STOP_WORDS.has(tok.norm) || (tok.norm.length < 3 && !SHORT_TECH_TOKENS.has(tok.norm))) {
      continue;
    }
    if (factExact.has(tok.norm)) continue;
    const stemMatch =
      isRegularWord(tok.raw, tok.norm, tok.isStart) &&
      stemVariants(tok.norm).some((s) => factStems.has(s));
    if (!stemMatch) failures.push(tok.raw);
  }
  checkVerbScope(bulletTokens, factTokens, failures);
}

export function verifyBulletFacts(
  bullet: string,
  citedFacts: readonly string[],
): FactVerificationResult {
  if (!bullet.trim()) return { passed: false, failures: ['empty_bullet'] };
  const failures: string[] = [];
  checkHyperboleAndBrackets(bullet, failures);
  checkNumbers(bullet, citedFacts, failures);
  checkTokensAndScope(bullet, citedFacts, failures);
  return { passed: failures.length === 0, failures };
}
