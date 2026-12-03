import type { ReactElement } from 'react';
import { cn } from '../utils/cn';

export interface DiffBullet {
  id: string;
  text: string;
  truthNodeIds: readonly string[];
  excerpt?: string | undefined;
}

export interface DiffStudioProps {
  bullets: readonly DiffBullet[];
  focusedId: string | null;
  onFocusBullet: (bullet: DiffBullet) => void;
  previewDir?: 'ltr' | 'rtl' | undefined;
  className?: string | undefined;
}

export function DiffStudio({
  bullets,
  focusedId,
  onFocusBullet,
  previewDir = 'ltr',
  className,
}: DiffStudioProps): ReactElement {
  return (
    <section
      aria-label="Tailored diff"
      dir={previewDir}
      className={cn('rounded-lg border border-border bg-surface', className)}
    >
      <ul className="divide-y divide-border">
        {bullets.map((bullet) => {
          const isFocused = bullet.id === focusedId;
          return (
            <li key={bullet.id}>
              <button
                type="button"
                data-testid={`bullet-${bullet.id}`}
                onFocus={() => onFocusBullet(bullet)}
                onClick={() => onFocusBullet(bullet)}
                className={cn(
                  'block w-full px-4 py-3 text-start text-sm leading-relaxed text-ink',
                  'hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)]',
                  isFocused && 'bg-surface-subtle',
                )}
              >
                {bullet.text}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}