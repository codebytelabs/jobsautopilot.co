import type { ReactElement, ReactNode } from 'react';

export default function QueueLoading(): ReactElement {
  return (
    <MotionLoading className="space-y-4 p-4">
      <header className="h-8 w-48 animate-pulse motion-reduce:animate-none rounded-md bg-surface-subtle" />
      <div className="grid gap-4 lg:grid-cols-[minmax(12rem,18rem)_1fr]">
        <aside className="space-y-2">
          <div className="h-16 animate-pulse motion-reduce:animate-none rounded-md bg-surface-subtle" />
          <div className="h-16 animate-pulse motion-reduce:animate-none rounded-md bg-surface-subtle" />
        </aside>
        <div className="h-56 animate-pulse motion-reduce:animate-none rounded-md border border-border bg-surface" />
      </div>
    </MotionLoading>
  );
}

function MotionLoading(props: { className: string; children: ReactNode }): ReactElement {
  return <div className={props.className}>{props.children}</div>;
}