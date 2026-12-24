import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError } from '@/shared/api';

/** Screens whose errors read differently from the generic wording (e.g. FILE_TOO_LARGE). */
export type ErrorContext = 'upload' | 'apk' | 'download' | 'review' | 'schematic' | 'study' | 'ask' | 'signIn' | 'invite' | 'passkey';

/** A backend code from an ApiError, a `{ code }` object (tus, XHR) or a bare code string. */
export function errorCode(error: unknown): string | undefined {
  if (error instanceof ApiError) return error.code;
  if (typeof error === 'string') return /^[A-Z][A-Z0-9_]+$/.test(error) ? error : undefined;
  if (typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string') return (error as { code: string }).code;
  return undefined;
}

const isNetworkError = (error: unknown): boolean =>
  (error instanceof TypeError && /fetch|network/i.test(error.message)) || (error instanceof ApiError && error.status === 0) || errorCode(error) === 'NETWORK';

/**
 * Message key (under `errors`) for an error. Copy is chosen by the backend `code`, never by its
 * English `title`: context override → shared code → network / 5xx → context fallback → generic.
 */
export function errorMessageKey(error: unknown, has: (key: string) => boolean, context?: ErrorContext): string {
  const code = errorCode(error);
  if (code && context && has(`${context}.${code}`)) return `${context}.${code}`;
  if (code && has(`codes.${code}`)) return `codes.${code}`;
  if (isNetworkError(error)) return 'network';
  if (error instanceof ApiError && error.status >= 500) return 'server';
  if (context && has(`${context}.fallback`)) return `${context}.fallback`;
  return 'generic';
}

/** `describe(error, context?)` → localized, human message. */
export function useDescribeError(): (error: unknown, context?: ErrorContext) => string {
  const t = useTranslations('errors');
  return useCallback(
    (error, context) => {
      const key = errorMessageKey(error, (k) => t.has(k as Parameters<typeof t.has>[0]), context);
      return t(key as Parameters<typeof t>[0]);
    },
    [t],
  );
}
