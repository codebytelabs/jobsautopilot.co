import type { ZodIssue } from 'zod';
import { CountryPackSchema, type CountryPack } from '../types/country';

export class CountryPackValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(issues[0] ?? 'Invalid country pack');
    this.name = 'CountryPackValidationError';
    this.issues = issues;
  }
}

function formatIssue(issue: ZodIssue): string {
  const path = issue.path.length > 0 ? issue.path.join('.') : 'pack';
  return `${path}: ${issue.message}`;
}

export function loadCountryPack(input: unknown): CountryPack {
  const parsed = CountryPackSchema.safeParse(input);
  if (!parsed.success) {
    throw new CountryPackValidationError(parsed.error.issues.map(formatIssue));
  }
  return parsed.data;
}
