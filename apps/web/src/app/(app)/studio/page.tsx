import { Suspense, type ReactElement } from 'react';
import { ThreePaneStudio } from '../../../components/workspace-studio/three-pane-studio';

function StudioFallback(): ReactElement {
  return <p className="text-sm text-ink-secondary">Loading studio…</p>;
}

export default function StudioPage(): ReactElement {
  return (
    <Suspense fallback={<StudioFallback />}>
      <ThreePaneStudio />
    </Suspense>
  );
}