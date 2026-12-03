import { gradeFor } from './grades';
import type { MatchGrade } from '../types/jobs';

export type FactStatus = 'extracted' | 'confirmed' | 'edited' | 'rejected';

export interface ScoreFact {
  status: FactStatus;
  skills: readonly string[];
  quantified: boolean;
}

export interface RubricInput {
  mustHaveSkills: readonly string[];
  facts: readonly ScoreFact[];
  seniorityStepsApart: number;
  requiresSponsorship: boolean;
  sponsorConfidence: string;
  domainOverlap: number;
  careerSwitch: boolean;
  workModeFit: boolean;
  salaryDisclosed: boolean;
  salaryAligned: boolean;
  stackOverlap: number;
  ageDays: number;
  languageOk: boolean;
  ghostPenalty: number;
}

export interface ScoreCard {
  total: number;
  grade: MatchGrade;
  components: Readonly<Record<string, number>>;
  topReasonsFor: string[];
  topGaps: string[];
  biggestLever: string;
  ghostPenalty: number;
}

const SENIORITY_POINTS = [15, 10, 5, 0] as const;

export function scoreJob(input: RubricInput): ScoreCard {
  const components = componentsFor(input);
  const base = Object.values(components).reduce((sum, points) => sum + points, 0);
  const ghostPenalty = clampPenalty(input.ghostPenalty);
  const total = clampScore(base + ghostPenalty);
  return {
    total,
    grade: gradeFor(total),
    components,
    topReasonsFor: reasonsFor(components),
    topGaps: gapsFor(input, components),
    biggestLever: leverFor(input),
    ghostPenalty,
  };
}

function componentsFor(input: RubricInput): Record<string, number> {
  return {
    skills: skillPoints(input),
    seniority: SENIORITY_POINTS[Math.min(3, Math.max(0, input.seniorityStepsApart))] ?? 0,
    visa: visaPoints(input),
    domain: domainPoints(input),
    location: input.workModeFit ? 10 : 0,
    evidence: evidencePoints(input.facts),
    compensation: compensationPoints(input),
    stack: Math.round(5 * clampUnit(input.stackOverlap)),
    freshness: freshnessPoints(input.ageDays),
    language: input.languageOk ? 5 : 0,
  };
}

function skillPoints(input: RubricInput): number {
  const mine = usableSkills(input.facts);
  if (input.mustHaveSkills.length === 0) return 20;
  const hits = input.mustHaveSkills.filter((skill) => mine.has(skill.toLowerCase())).length;
  return Math.round(20 * (hits / input.mustHaveSkills.length));
}

export function usableSkills(facts: readonly ScoreFact[]): Set<string> {
  const skills = new Set<string>();
  for (const fact of facts) {
    if (fact.status !== 'confirmed' && fact.status !== 'edited') continue;
    for (const skill of fact.skills) skills.add(skill.toLowerCase());
  }
  return skills;
}

function visaPoints(input: RubricInput): number {
  if (!input.requiresSponsorship) return 15;
  if (input.sponsorConfidence === 'verified_sponsor') return 15;
  if (input.sponsorConfidence === 'historical_sponsor') return 15;
  if (input.sponsorConfidence === 'jd_mentioned') return 8;
  if (input.sponsorConfidence === 'unverified') return 4;
  return 0;
}

function domainPoints(input: RubricInput): number {
  const base = 10 * clampUnit(input.domainOverlap);
  if (!input.careerSwitch) return Math.round(base);
  return Math.min(10, Math.round(base + 4));
}

function evidencePoints(facts: readonly ScoreFact[]): number {
  const quantified = facts.filter((fact) => fact.quantified && usable(fact.status)).length;
  return Math.min(8, quantified * 2);
}

function compensationPoints(input: RubricInput): number {
  if (!input.salaryDisclosed || input.salaryAligned) return 7;
  return 0;
}

function freshnessPoints(ageDays: number): number {
  if (ageDays < 7) return 5;
  if (ageDays < 14) return 3;
  return 1;
}

function usable(status: FactStatus): boolean {
  return status === 'confirmed' || status === 'edited';
}

function reasonsFor(components: Readonly<Record<string, number>>): string[] {
  return Object.entries(components)
    .filter((entry) => entry[1] > 0)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3)
    .map(([name]) => name);
}

function gapsFor(input: RubricInput, components: Readonly<Record<string, number>>): string[] {
  const gaps: string[] = [];
  if ((components.skills ?? 0) < 20) gaps.push('Missing must-have skill overlap');
  if ((components.visa ?? 0) === 0 && input.requiresSponsorship) gaps.push('Sponsorship is blocked');
  if (!input.languageOk) gaps.push('Language or CEFR requirement is open');
  return gaps.slice(0, 3);
}

function leverFor(input: RubricInput): string {
  const missing = input.mustHaveSkills.find((skill) => !usableSkills(input.facts).has(skill.toLowerCase()));
  if (missing) return `Confirm ${missing} in your Truth Ledger to raise this role`;
  return 'Confirm one more quantified achievement in your Truth Ledger';
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function clampPenalty(value: number): number {
  return Math.max(-20, Math.min(0, value));
}
