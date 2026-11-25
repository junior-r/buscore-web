import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './generated/schema';
import { CSRF_COOKIE, CSRF_HEADER, needsCsrf, readCookie, refreshSession } from './session';

const isBrowser = typeof window !== 'undefined';

/**
 * Typed client for the BusCore backend, the only server this app talks to.
 * Browser: same origin (Cloudflare routes /api/* to the backend), session cookie + CSRF header.
 * Server components: BACKEND_INTERNAL_URL (Docker network address, not a secret).
 */
export const api = createClient<paths>({
  baseUrl: isBrowser ? '' : (process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:3010'),
  credentials: 'same-origin',
});

const retries = new WeakMap<Request, Request>();

const sessionMiddleware: Middleware = {
  onRequest({ request }) {
    if (needsCsrf(request.method)) request.headers.set(CSRF_HEADER, readCookie(CSRF_COOKIE) ?? '');
    retries.set(request, request.clone());
    return request;
  },
  async onResponse({ request, response }) {
    // Expired access token: refresh once, then replay the request with the new CSRF token.
    if (response.status !== 401 || request.url.includes('/api/v1/auth/')) return response;
    const retry = retries.get(request);
    if (!retry || !(await refreshSession())) return response;
    if (needsCsrf(retry.method)) retry.headers.set(CSRF_HEADER, readCookie(CSRF_COOKIE) ?? '');
    return fetch(retry);
  },
};

if (isBrowser) api.use(sessionMiddleware);
