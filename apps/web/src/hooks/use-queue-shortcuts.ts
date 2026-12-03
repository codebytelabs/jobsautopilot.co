'use client';

import { useCallback, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { resolveQueueKeyboard, type QueueCommand } from '../components/queue/queue-keys';

export type QueueShortcutHandler = (command: QueueCommand) => void;

export function useQueueShortcuts(params: {
  disableShortcuts: boolean;
  onCommand: QueueShortcutHandler;
}): { onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void } {
  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      const command = resolveQueueKeyboard(event, !params.disableShortcuts);
      if (!command) return;
      event.preventDefault();
      params.onCommand(command);
    },
    [params.disableShortcuts, params.onCommand],
  );
  return { onKeyDown };
}