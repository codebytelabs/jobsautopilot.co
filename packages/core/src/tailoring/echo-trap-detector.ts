export type EchoTrapKind = 'phrase_lift' | 'voice_echo' | 'ai_cliche';

export interface EchoTrapInput {
  readonly draftText: string;
  readonly postingText: string;
  readonly hardKeywords?: readonly string[] | undefined;
}

export interface EchoTrapHit {
  readonly kind: EchoTrapKind;
  readonly phrase: string;
  readonly suggestion: string;
}

export interface EchoTrapReport {
  readonly clean: boolean;
  readonly score: number;
  readonly phraseLifts: readonly EchoTrapHit[];
  readonly voiceAndAiTells: readonly EchoTrapHit[];
  readonly summaryLabel: string;
}

interface TellRule {
  readonly phrase: string;
  readonly pattern: RegExp;
  readonly suggestion: string;
  readonly requirePostingEcho: boolean;
}

const MIN_PHRASE_LIFT_WORDS = 5;

const STOCK_FILLER_PHRASES: readonly string[] = [
  'work closely with the team',
  'in a fast paced',
  'fast paced environment',
  'as well as the',
  'on a daily basis',
  'in order to ensure',
  'we are looking for a',
  'with a focus on',
  'at the same time',
  'cross functional teams and',
];

const VOICE_ECHO_RULES: readonly TellRule[] = [
  { phrase: 'messy', pattern: /\bmessy\b/i, suggestion: 'Name the concrete problem (e.g., fragmented pipelines or unstandardized schemas).', requirePostingEcho: true },
  { phrase: 'create leverage', pattern: /\bcreate\s+leverage\b/i, suggestion: 'State the measurable multiplier (e.g., automated deploys, reduced toil).', requirePostingEcho: true },
  { phrase: 'rockstar', pattern: /\brock\s*-?\s*star\b/i, suggestion: 'Remove hype label; cite a verified system or delivery outcome.', requirePostingEcho: false },
  { phrase: 'ninja', pattern: /\bninja\b/i, suggestion: 'Replace with your actual role specialty and core stack.', requirePostingEcho: false },
  { phrase: 'hit the ground running', pattern: /\bhit\s+the\s+ground\s+running\b/i, suggestion: 'Specify the first 30-day task you can own with your current stack.', requirePostingEcho: true },
  { phrase: 'ship quickly', pattern: /\bship\s+quickly\b/i, suggestion: 'Describe a real release cadence, rollout metric, or cycle-time gain.', requirePostingEcho: true },
  { phrase: 'wear many hats', pattern: /\bwear\s+many\s+hats\b/i, suggestion: 'List the two or three functions you actually led or owned.', requirePostingEcho: true },
  { phrase: 'fast-paced environment', pattern: /\bfast[-\s]paced\s+environment\b/i, suggestion: 'Cut stock phrase; describe team cadence or delivery pressure concretely.', requirePostingEcho: true },
];

const AI_CLICHE_RULES: readonly TellRule[] = [
  { phrase: 'thrilled to apply', pattern: /\bthrilled\s+to\s+apply\b/i, suggestion: 'Open directly with the role and the problem you can solve.', requirePostingEcho: false },
  { phrase: 'excited to apply', pattern: /\bexcited\s+to\s+apply\b/i, suggestion: 'Start with a concrete role hook instead of generic enthusiasm.', requirePostingEcho: false },
  { phrase: 'i am writing to express my interest', pattern: /\bi\s+am\s+writing\s+to\s+express\s+my\s+interest\b/i, suggestion: 'Cut the preamble; lead with the role title and relevant output.', requirePostingEcho: false },
  { phrase: 'proven track record', pattern: /\bproven\s+track\s+record\b/i, suggestion: 'Replace with a specific verified metric, uptime target, or shipped system.', requirePostingEcho: false },
  { phrase: 'delve', pattern: /\bdelv(?:e|ed|es|ing)\b/i, suggestion: 'Use a plain verb such as "audit", "investigate", or "analyze".', requirePostingEcho: false },
  { phrase: 'tapestry', pattern: /\btapestry\b/i, suggestion: 'Remove metaphor; name the concrete systems, teams, or domains.', requirePostingEcho: false },
  { phrase: 'synergize', pattern: /\bsynergiz(?:e|ed|es|ing)\b/i, suggestion: 'Use "align", "partner", or "coordinate" instead.', requirePostingEcho: false },
  { phrase: 'synergy', pattern: /\bsynergy\b/i, suggestion: 'State the actual cross-team result instead of buzzwords.', requirePostingEcho: false },
  { phrase: 'passionate self-starter', pattern: /\bpassionate\s+self[-\s]starter\b/i, suggestion: 'Show initiative through a project you scoped and delivered.', requirePostingEcho: false },
  { phrase: 'leverage my expertise', pattern: /\bleverage\s+my\s+expertise\b/i, suggestion: 'Name the exact tool or method you will apply to their workload.', requirePostingEcho: false },
  { phrase: 'seamless', pattern: /\bseamless(?:ly)?\b/i, suggestion: 'Quantify the transition (e.g., zero downtime, lower latency).', requirePostingEcho: false },
];

function tokenizeNormalized(text: string): string[] {
  const cleaned = text.toLowerCase().replace(/[\u2018\u2019']/g, '');
  return cleaned.match(/[a-z0-9]+/g) ?? [];
}

function buildHardKeywordStrings(hardKeywords?: readonly string[]): string[] {
  if (!hardKeywords) return [];
  return hardKeywords
    .map((kw) => tokenizeNormalized(kw).join(' '))
    .filter((norm) => norm.length > 0);
}

function isExemptSpan(span: string, hardKeywordNorms: readonly string[]): boolean {
  const spanWords = span.split(' ').length;
  const isFiller = STOCK_FILLER_PHRASES.some(
    (filler) => filler === span || (spanWords <= 6 && span.includes(filler)),
  );
  if (isFiller) return true;
  return hardKeywordNorms.some((kw) => {
    const kwWords = kw.split(' ').length;
    return kw === span || kw.includes(span) || (kwWords >= 2 && span.includes(kw) && spanWords <= kwWords + 2);
  });
}

function buildPostingFiveGrams(postingTokens: readonly string[]): Set<string> {
  const grams = new Set<string>();
  for (let i = 0; i <= postingTokens.length - MIN_PHRASE_LIFT_WORDS; i += 1) {
    grams.add(postingTokens.slice(i, i + MIN_PHRASE_LIFT_WORDS).join(' '));
  }
  return grams;
}

function matchMaximalSpan(
  draftTokens: readonly string[],
  postingTokens: readonly string[],
  startIdx: number,
  postingGrams: ReadonlySet<string>,
): number {
  const seed = draftTokens.slice(startIdx, startIdx + MIN_PHRASE_LIFT_WORDS).join(' ');
  if (!postingGrams.has(seed)) return 0;
  let best = MIN_PHRASE_LIFT_WORDS;
  for (let p = 0; p <= postingTokens.length - MIN_PHRASE_LIFT_WORDS; p += 1) {
    let len = 0;
    while (
      startIdx + len < draftTokens.length &&
      p + len < postingTokens.length &&
      draftTokens[startIdx + len] === postingTokens[p + len]
    ) {
      len += 1;
    }
    if (len > best) best = len;
  }
  return best;
}

function findPhraseLifts(
  draftText: string,
  postingText: string,
  hardKeywords?: readonly string[],
): EchoTrapHit[] {
  const draftTokens = tokenizeNormalized(draftText);
  const postingTokens = tokenizeNormalized(postingText);
  if (draftTokens.length < MIN_PHRASE_LIFT_WORDS || postingTokens.length < MIN_PHRASE_LIFT_WORDS) {
    return [];
  }
  const postingGrams = buildPostingFiveGrams(postingTokens);
  const hardNorms = buildHardKeywordStrings(hardKeywords);
  const seen = new Set<string>();
  const hits: EchoTrapHit[] = [];
  for (let i = 0; i <= draftTokens.length - MIN_PHRASE_LIFT_WORDS; ) {
    const spanLen = matchMaximalSpan(draftTokens, postingTokens, i, postingGrams);
    if (spanLen === 0) { i += 1; continue; }
    const span = draftTokens.slice(i, i + spanLen).join(' ');
    if (!seen.has(span) && !isExemptSpan(span, hardNorms)) {
      seen.add(span);
      hits.push({
        kind: 'phrase_lift',
        phrase: span,
        suggestion: 'Rewrite in your own concrete task-and-outcome language instead of mirroring the posting.',
      });
    }
    i += spanLen;
  }
  return hits;
}

function collectRuleHits(
  draftText: string,
  postingText: string,
  rules: readonly TellRule[],
  kind: 'voice_echo' | 'ai_cliche',
): EchoTrapHit[] {
  const hits: EchoTrapHit[] = [];
  for (const rule of rules) {
    if (!rule.pattern.test(draftText)) continue;
    if (rule.requirePostingEcho && !rule.pattern.test(postingText)) continue;
    hits.push({ kind, phrase: rule.phrase, suggestion: rule.suggestion });
  }
  return hits;
}

function computeScore(phraseLifts: readonly EchoTrapHit[], tells: readonly EchoTrapHit[]): number {
  let penalty = phraseLifts.length * 18;
  for (const hit of tells) {
    penalty += hit.kind === 'voice_echo' ? 12 : 10;
  }
  return Math.max(0, 100 - penalty);
}

function formatSummaryLabel(phraseCount: number, tellCount: number): string {
  const phraseWord = phraseCount === 1 ? 'Phrase Lift' : 'Phrase Lifts';
  const tellWord = tellCount === 1 ? 'AI Cliché' : 'AI Clichés';
  return `${phraseCount} ${phraseWord} · ${tellCount} ${tellWord}`;
}

export function detectEchoTraps(input: EchoTrapInput): EchoTrapReport {
  const phraseLifts = findPhraseLifts(input.draftText, input.postingText, input.hardKeywords);
  const voiceEchoes = collectRuleHits(input.draftText, input.postingText, VOICE_ECHO_RULES, 'voice_echo');
  const aiCliches = collectRuleHits(input.draftText, input.postingText, AI_CLICHE_RULES, 'ai_cliche');
  const voiceAndAiTells = [...voiceEchoes, ...aiCliches];
  const score = computeScore(phraseLifts, voiceAndAiTells);
  return {
    clean: phraseLifts.length === 0 && voiceAndAiTells.length === 0,
    score,
    phraseLifts,
    voiceAndAiTells,
    summaryLabel: formatSummaryLabel(phraseLifts.length, voiceAndAiTells.length),
  };
}
