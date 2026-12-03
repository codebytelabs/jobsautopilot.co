'use client';

import type { ReactElement } from 'react';
import { SkillGapRoadmap } from '../../../../components/career/skill-gap-roadmap';

const SAMPLE = [
  { skill: 'rust', jobCount: 4 },
  { skill: 'kafka', jobCount: 3 },
];

export default function SkillRoadmapPage(): ReactElement {
  return (
    <main>
      <h1>Skill roadmap</h1>
      <p>Top gaps from your last queued roles (server ranks on save).</p>
      <SkillGapRoadmap skills={SAMPLE} />
    </main>
  );
}