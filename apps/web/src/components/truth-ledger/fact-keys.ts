export type FactAction = 'confirm' | 'edit' | 'reject' | 'excerpt';

export function factActionForKey(key: string): FactAction | null {
  if (key === 'Enter') return 'confirm';
  if (key === 'e' || key === 'E') return 'edit';
  if (key === 'Backspace') return 'reject';
  if (key === ' ') return 'excerpt';
  return null;
}
