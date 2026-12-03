'use client';

import type { ReactElement } from 'react';

export type SkillGapRow = { skill: string; jobCount: number };

type Props = { skills: SkillGapRow[] };

const WEEKS = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

export function SkillGapRoadmap({ skills }: Props): ReactElement {
  return (
    <section>
      <h2>30-day skill roadmap</h2>
      <ol>
        {skills.map((row) => (
          <li key={row.skill}>
            {row.skill} — unlocks {row.jobCount} queued roles
          </li>
        ))}
      </ol>
      <h3>Study checklist</h3>
      <ul>
        {WEEKS.map((week) => (
          <li key={week}>
            {week}: project slice on top missing skill
          </li>
        ))}
      </ul>
    </section>
  );
}