/**
 * Browser session plumbing for the generated client: CSRF double-submit header on mutations and
 * one shared refresh of the HttpOnly session cookies when the access token expired.
 */
export const CSRF_COOKIE = 'buscore_csrf';
export const CSRF_HEADER = 'x-csrf-token';

export function readCookie(name: string, cookie: string = typeof document === 'undefined' ? '' : document.cookie): string | undefined {
  for (const part of cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
export const needsCsrf = (method: string) => !SAFE.has(method.toUpperCase());

let refreshing: Promise<boolean> | null = null;

/** Rotates the session cookies once, however many requests saw a 401 at the same time. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/v1/auth/refresh', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { [CSRF_HEADER]: readCookie(CSRF_COOKIE) ?? '' },
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}
