export type QueueCommand =
  | 'next'
  | 'prev'
  | 'approve'
  | 'skip'
  | 'block'
  | 'rubric'
  | 'skipped';

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function queueCommand(key: string, shortcutsEnabled: boolean): QueueCommand | null {
  if (!shortcutsEnabled) return null;
  if (key === 'j' || key === 'J') return 'next';
  if (key === 'k' || key === 'K') return 'prev';
  if (key === 'a' || key === 'A') return 'approve';
  if (key === 's' || key === 'S') return 'skip';
  if (key === 'b' || key === 'B') return 'block';
  if (key === ' ') return 'rubric';
  if (key === 'w' || key === 'W') return 'skipped';
  return null;
}

export function resolveQueueKeyboard(
  event: { key: string; target: EventTarget | null },
  shortcutsEnabled: boolean,
): QueueCommand | null {
  if (!shortcutsEnabled) return null;
  if (isTypingTarget(event.target)) return null;
  return queueCommand(event.key, true);
}