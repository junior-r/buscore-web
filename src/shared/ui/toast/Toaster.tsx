'use client';

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, m } from '../motion/motion';
import { dismissToast, getServerToasts, getToasts, subscribeToasts, type Toast, type ToastKind } from './toast-store';

const ICON = { error: XCircle, warn: AlertTriangle, success: CheckCircle2, info: Info } as const;
const TONE: Record<ToastKind, string> = {
  error: 'text-danger',
  warn: 'text-warn',
  success: 'text-success',
  info: 'text-info',
};
const BAR: Record<ToastKind, string> = { error: 'bg-danger', warn: 'bg-warn', success: 'bg-success', info: 'bg-info' };

/** One toast: counts down only while nobody hovers or focuses it; the bar shows the time left. */
function ToastItem({ toast, closeLabel }: { toast: Toast; closeLabel: string }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.durationMs);
  const startedAt = useRef(0);

  useEffect(() => {
    if (remaining.current === null || paused) return;
    startedAt.current = Date.now();
    const timer = setTimeout(() => dismissToast(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      if (remaining.current !== null) remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    };
  }, [paused, toast.id]);

  const Icon = ICON[toast.kind];
  return (
    <m.li
      layout
      initial={{ opacity: 0, y: -12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 48, scale: 0.96, transition: { duration: 0.16 } }}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-line bg-surface p-4 pr-2 shadow-pop"
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${TONE[toast.kind]}`} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="text-sm text-ink">{toast.message}</p>
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action!.onClick();
              dismissToast(toast.id);
            }}
            className="step rounded-md bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong hover:bg-accent hover:text-accent-ink"
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismissToast(toast.id)}
        aria-label={closeLabel}
        className="step flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
      >
        <X className="size-4" aria-hidden />
      </button>
      {toast.durationMs !== null && (
        <span
          aria-hidden
          className={`absolute bottom-0 left-0 h-0.5 w-full origin-left ${BAR[toast.kind]} opacity-60`}
          style={{ animation: `toast-timer ${toast.durationMs}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }}
        />
      )}
    </m.li>
  );
}

/**
 * Toast stack: top-right on desktop, above the bottom tab bar on phones. Errors are announced
 * assertively (`role=alert`), the rest politely.
 */
export function Toaster({ closeLabel, regionLabel }: { closeLabel: string; regionLabel: string }) {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);
  return (
    <section aria-label={regionLabel} className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:inset-x-auto lg:bottom-auto lg:right-6 lg:top-20">
      <ol className="flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} closeLabel={closeLabel} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
