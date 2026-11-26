/** Kinds share one look; `error` stays longer and is announced assertively. */
export type ToastKind = 'error' | 'warn' | 'success' | 'info';

export interface ToastAction {
  readonly label: string;
  readonly onClick: () => void;
}

export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly message: string;
  readonly action?: ToastAction;
  /** null = stays until dismissed (toasts with an action). */
  readonly durationMs: number | null;
}

export const MAX_TOASTS = 3;
const MIN_MS = 4000;
const MAX_MS = 10_000;
const MIN_ERROR_MS = 6000;

/**
 * How long a message stays: long enough to read (1.5 s + 60 ms per character, 4–10 s), errors at
 * least 6 s, and never auto-dismissed when it offers an action. Same rule on Android.
 */
export function toastDuration(message: string, kind: ToastKind, hasAction: boolean): number | null {
  if (hasAction) return null;
  const base = Math.min(MAX_MS, Math.max(MIN_MS, 1500 + 60 * message.length));
  return kind === 'error' ? Math.max(MIN_ERROR_MS, base) : base;
}

let toasts: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Shows a toast; the oldest one leaves when more than three are open. Same text twice = one toast. */
export function notify(kind: ToastKind, message: string, action?: ToastAction): number {
  const same = toasts.find((t) => t.kind === kind && t.message === message);
  if (same) return same.id;
  const toast: Toast = { id: nextId++, kind, message, action, durationMs: toastDuration(message, kind, Boolean(action)) };
  toasts = [...toasts, toast].slice(-MAX_TOASTS);
  emit();
  return toast.id;
}

export function dismissToast(id: number): void {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getToasts = (): readonly Toast[] => toasts;
const EMPTY: readonly Toast[] = [];
export const getServerToasts = (): readonly Toast[] => EMPTY;
