import type { CountryLintIssue, CountryLintResult, CountryPack, CountryPackId } from '@ja/core/types';
import { getCountryPack } from './packs';

const CEFR_LEVELS: ReadonlySet<string> = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export type ResumeLanguage = {
  name?: string;
  cefr?: string | null;
};

export type ResumeLintInput = {
  paper_size?: string;
  page_count?: number;
  seniority?: 'junior' | 'senior';
  languages?: readonly ResumeLanguage[];
  opt_in?: Readonly<Record<string, boolean>>;
  opt_in_protected?: Readonly<Record<string, boolean>>;
  fields?: Readonly<Record<string, unknown>>;
  bullets?: readonly string[];
  employment_gap_months?: number;
  photo?: unknown;
  dob?: unknown;
  marital_status?: unknown;
  nationality?: unknown;
};

type FieldHits = {
  errors: CountryLintIssue[];
  stripped: string[];
};

function asRecord(doc: ResumeLintInput): Record<string, unknown> {
  return doc as unknown as Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPresent(value: unknown): boolean {
  return value !== undefined && value !== null && value !== false && value !== '';
}

function fieldValue(doc: ResumeLintInput, field: string): unknown {
  const direct = asRecord(doc)[field];
  if (direct !== undefined) {
    return direct;
  }
  return doc.fields?.[field];
}

function hasOptIn(doc: ResumeLintInput, field: string): boolean {
  if (doc.opt_in?.[field] === true || doc.opt_in_protected?.[field] === true) {
    return true;
  }
  const nested = doc.fields?.[field];
  return isRecord(nested) && nested['opt_in'] === true;
}

function lintForbidden(doc: ResumeLintInput, fields: readonly string[]): FieldHits {
  const errors: CountryLintIssue[] = [];
  const stripped: string[] = [];
  for (const field of fields) {
    if (!isPresent(fieldValue(doc, field))) {
      continue;
    }
    stripped.push(field);
    errors.push({
      code: 'FORBIDDEN_FIELD',
      field,
      message: `${field} is not allowed on this country pack and was stripped.`,
    });
  }
  return { errors, stripped };
}

function lintOptIn(doc: ResumeLintInput, fields: readonly string[], blocked: ReadonlySet<string>): FieldHits {
  const errors: CountryLintIssue[] = [];
  const stripped: string[] = [];
  for (const field of fields) {
    if (blocked.has(field) || !isPresent(fieldValue(doc, field)) || hasOptIn(doc, field)) {
      continue;
    }
    stripped.push(field);
    errors.push({
      code: 'OPT_IN_REQUIRED',
      field,
      message: `${field} stays off until the resume sets opt_in true for that field.`,
    });
  }
  return { errors, stripped };
}

function lintCefr(doc: ResumeLintInput, required: boolean): CountryLintIssue[] {
  if (!required) {
    return [];
  }
  const languages = doc.languages ?? [];
  if (languages.length === 0) {
    return [
      {
        code: 'CEFR_REQUIRED',
        field: 'languages',
        message: 'de_dach requires a CEFR level (A1–C2) on each language.',
      },
    ];
  }
  const issues: CountryLintIssue[] = [];
  for (const [index, language] of languages.entries()) {
    const level = (language.cefr ?? '').toUpperCase();
    if (CEFR_LEVELS.has(level)) {
      continue;
    }
    const label = language.name ?? String(index);
    issues.push({
      code: 'CEFR_REQUIRED',
      field: `languages.${index}.cefr`,
      message: `${label} is missing a CEFR level from A1 to C2.`,
    });
  }
  return issues;
}

function lintLayout(doc: ResumeLintInput, pack: CountryPack): CountryLintIssue[] {
  const issues: CountryLintIssue[] = [];
  if (doc.paper_size !== undefined && doc.paper_size !== pack.paper_size) {
    issues.push({
      code: 'PAPER_SIZE',
      field: 'paper_size',
      message: `Paper size must be ${pack.paper_size}.`,
    });
  }
  if (doc.page_count === undefined) {
    return issues;
  }
  const cap = doc.seniority === 'senior' ? pack.max_pages_senior : pack.max_pages_junior;
  if (doc.page_count > cap) {
    issues.push({
      code: 'PAGE_LIMIT',
      field: 'page_count',
      message: `Page count ${doc.page_count} exceeds the ${cap}-page cap.`,
    });
  }
  return issues;
}

function lintBulletWarnings(doc: ResumeLintInput, maxWords: number): CountryLintIssue[] {
  const warnings: CountryLintIssue[] = [];
  for (const [index, bullet] of (doc.bullets ?? []).entries()) {
    const words = bullet.trim().split(/\s+/).filter((word) => word.length > 0).length;
    if (words <= maxWords) {
      continue;
    }
    warnings.push({
      code: 'BULLET_LENGTH',
      field: `bullets.${index}`,
      message: `Bullet has ${words} words; limit is ${maxWords}.`,
    });
  }
  return warnings;
}

function lintWarnings(doc: ResumeLintInput, pack: CountryPack): CountryLintIssue[] {
  const warnings = lintBulletWarnings(doc, pack.lint_rules.max_bullet_words);
  const gap = doc.employment_gap_months;
  const gapCap = pack.lint_rules.flag_employment_gaps_months_gt;
  if (gap !== undefined && gap > gapCap) {
    warnings.push({
      code: 'EMPLOYMENT_GAP',
      field: 'employment_gap_months',
      message: `Employment gap of ${gap} months exceeds ${gapCap}.`,
    });
  }
  return warnings;
}

export function lintResumeAgainstCountryPack(
  resumeDoc: ResumeLintInput,
  packId: CountryPackId,
): CountryLintResult {
  const pack = getCountryPack(packId);
  const forbidden = lintForbidden(resumeDoc, pack.forbidden_fields);
  const optIn = lintOptIn(resumeDoc, pack.opt_in_only_fields, new Set(forbidden.stripped));
  const errors = [
    ...forbidden.errors,
    ...optIn.errors,
    ...lintCefr(resumeDoc, pack.lint_rules.require_cefr_for_languages),
    ...lintLayout(resumeDoc, pack),
  ];
  return {
    passed: errors.length === 0,
    errors,
    warnings: lintWarnings(resumeDoc, pack),
    auto_stripped_fields: [...forbidden.stripped, ...optIn.stripped],
  };
}
