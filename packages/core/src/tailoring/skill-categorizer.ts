export interface SkillCategoryGroup {
  readonly category: string;
  readonly skills: readonly string[];
}

const CATEGORY_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ['Languages', /^(go|golang|typescript|javascript|python|rust|java|kotlin|c\+\+|c#|ruby|swift|sql|scala|php|bash|html|css|r|solidity)$/i],
  ['Data & AI', /^(postgresql|postgres|mysql|sqlite|mongodb|redis|kafka|rabbitmq|snowflake|bigquery|spark|airflow|dbt|rag|llm evals?|llms?|pytorch|tensorflow|pgvector|vector search|machine learning|nlp|openai|embeddings|tableau|amplitude)$/i],
  ['Infrastructure', /^(kubernetes|k8s|docker|aws|gcp|azure|terraform|helm|ci\/cd|github actions|linux|grpc|microservices|observability|prometheus|grafana|opentelemetry|nginx|serverless|security)$/i],
  ['Frameworks & Product', /^(next\.js|react|vue|angular|svelte|node\.js|express|fastapi|django|flask|spring|graphql|rest|tailwind css|figma|design systems?|product strategy|growth|a\/b testing|seo|stripe|checkout|billing|ios|swiftui)$/i],
  ['Finance & Strategy', /^(financial modeling|dcf|valuation|m&a|private equity|lbo|fp&a|risk management|portfolio management|bloomberg|gaap|audit|due diligence|forecasting|strategy)$/i],
  ['Operations & Domain', /^(clinical ops|hipaa|ehr|supply chain|logistics|operations|compliance|stakeholder management|agile|scrum|program management)$/i],
];

const FALLBACK_CATEGORY = 'Core & Domain';

function classifySkill(skill: string): string {
  for (const [category, pattern] of CATEGORY_PATTERNS) {
    if (pattern.test(skill)) return category;
  }
  const lower = skill.toLowerCase();
  if (/\b(ai|ml|llm|data|sql|analytics|eval|vector)\b/.test(lower)) return 'Data & AI';
  if (/\b(cloud|infra|devops|k8s|platform|network|sre)\b/.test(lower)) return 'Infrastructure';
  if (/\b(product|design|ux|ui|frontend|mobile|web)\b/.test(lower)) return 'Frameworks & Product';
  if (/\b(finance|capital|equity|accounting|treasury|investment)\b/.test(lower)) return 'Finance & Strategy';
  return FALLBACK_CATEGORY;
}

function dedupeSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of skills) {
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function capCategoryCount(groups: SkillCategoryGroup[], maxGroups: number): SkillCategoryGroup[] {
  if (groups.length <= maxGroups) return groups;
  const sorted = [...groups].sort((a, b) => b.skills.length - a.skills.length);
  const kept = sorted.slice(0, maxGroups - 1);
  const overflow = sorted.slice(maxGroups - 1).flatMap((g) => g.skills);
  const existingFallback = kept.find((g) => g.category === FALLBACK_CATEGORY);
  if (existingFallback) {
    return kept.map((g) =>
      g.category === FALLBACK_CATEGORY ? { category: g.category, skills: [...g.skills, ...overflow] } : g,
    );
  }
  return [...kept, { category: FALLBACK_CATEGORY, skills: overflow }];
}

/** Deterministically groups a flat skill list into 2-4 labeled category rows. */
export function categorizeSkills(skills: readonly string[]): SkillCategoryGroup[] {
  const clean = dedupeSkills(skills);
  if (clean.length === 0) return [];
  const buckets = new Map<string, string[]>();
  for (const skill of clean) {
    const category = classifySkill(skill);
    const list = buckets.get(category) ?? [];
    list.push(skill);
    buckets.set(category, list);
  }
  const ordered: SkillCategoryGroup[] = Array.from(buckets.entries()).map(([category, items]) => ({
    category,
    skills: items,
  }));
  return capCategoryCount(ordered, 4);
}
