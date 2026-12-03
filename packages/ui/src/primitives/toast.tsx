'use client';

import { X } from 'lucide-react';
import {
  createContext,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../utils/cn';

export type ToastVariant = 'neutral' | 'emerald' | 'amber' | 'crimson';

export interface ToastAction {
  label: string;
  kbd?: string | undefined;
  onClick: () => void;
}

export interface ToastInput {
  title: string;
  description?: string | undefined;
  variant?: ToastVariant | undefined;
  durationMs?: number | undefined;
  action?: ToastAction | undefined;
}

export interface ToastRecord extends ToastInput {
  id: string;
  variant: ToastVariant;
  durationMs: number;
}

export interface ToastContextValue {
  toasts: readonly ToastRecord[];
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_VARIANT_CLASSES: Record<ToastVariant, string> = {
  neutral: 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]',
  emerald:
    'border-[var(--signal-emerald-border)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-s-2 border-s-[var(--signal-emerald)]',
  amber:
    'border-[var(--signal-amber-border)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-s-2 border-s-[var(--signal-amber-ring)]',
  crimson:
    'border-[var(--signal-crimson-border)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-s-2 border-s-[var(--signal-crimson)]',
};

function useToastAutoDismiss(
  id: string,
  durationMs: number,
  paused: boolean,
  onDismiss: (id: string) => void,
): void {
  useEffect(() => {
    if (paused || durationMs <= 0) return undefined;
    const timer = window.setTimeout(() => onDismiss(id), durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, id, onDismiss, paused]);
}

function ToastActionControls({
  id,
  action,
  onDismiss,
}: {
  id: string;
  action: ToastAction | undefined;
  onDismiss: (id: string) => void;
}): ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {action ? (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            onDismiss(id);
          }}
          className="inline-flex min-h-[28px] items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-subtle)] ps-2 pe-2 text-xs font-medium text-[var(--signal-cobalt)] hover:bg-[var(--bg-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <span>{action.label}</span>
          {action.kbd ? (
            <kbd className="font-mono text-[11px] text-[var(--ink-tertiary)]">{action.kbd}</kbd>
          ) : null}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-xs)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function ToastItemCard({
  item,
  onDismiss,
}: {
  item: ToastRecord;
  onDismiss: (id: string) => void;
}): ReactElement {
  const [paused, setPaused] = useState(false);
  const isAssertive = item.variant === 'crimson';
  useToastAutoDismiss(item.id, item.durationMs, paused, onDismiss);

  return (
    <div
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        'flex min-h-[44px] items-start justify-between gap-3 rounded-[var(--radius-md)] border ps-3.5 pe-3 py-2.5 text-start shadow-[var(--elev-2)]',
        TOAST_VARIANT_CLASSES[item.variant],
      )}
    >
      <div className="min-w-0 flex-1 text-start">
        <p className="text-xs font-medium text-[var(--ink-primary)]">{item.title}</p>
        {item.description ? (
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{item.description}</p>
        ) : null}
      </div>
      <ToastActionControls id={item.id} action={item.action} onDismiss={onDismiss} />
    </div>
  );
}

export function ToastViewport({
  toasts,
  onDismiss,
  className,
}: {
  toasts: readonly ToastRecord[];
  onDismiss: (id: string) => void;
  className?: string | undefined;
}): ReactElement {
  return (
    <div
      aria-label="Notifications"
      className={cn(
        'fixed bottom-4 end-4 z-50 flex w-[min(calc(100vw-2rem),380px)] flex-col gap-2',
        className,
      )}
    >
      {toasts.map((item) => (
        <ToastItemCard key={item.id} item={item} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export function ToastProvider({
  children,
  renderViewport = true,
}: {
  children: ReactNode;
  renderViewport?: boolean | undefined;
}): ReactElement {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const toast = useCallback((input: ToastInput): string => {
    counterRef.current += 1;
    const id = `ja-toast-${counterRef.current}`;
    const record: ToastRecord = {
      ...input,
      id,
      variant: input.variant ?? 'neutral',
      durationMs: input.durationMs ?? 5000,
    };
    setToasts((prev) => [...prev, record]);
    return id;
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, toast, dismiss, clear }),
    [toasts, toast, dismiss, clear],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {renderViewport ? <ToastViewport toasts={toasts} onDismiss={dismiss} /> : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
