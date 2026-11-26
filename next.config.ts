import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// i18n without locale URLs: src/app/i18n/request.ts picks the locale per request.
const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts');

const isDev = process.env.NODE_ENV === 'development';
const backend = process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:3010';
const tusd = process.env.TUSD_INTERNAL_URL ?? 'http://localhost:8085';

// Strict CSP: the browser may only talk to this origin (Cloudflare routes /api and /files to the
// backend). TODO(Phase 1): nonce-based script-src to drop 'unsafe-inline'.
const csp = [
  "default-src 'self'",
  // Cloudflare Turnstile (sign-in / invite): its script and its challenge iframe.
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  // tus clients POST to /files/ (trailing slash); a 308 to /files would break uploads.
  skipTrailingSlashRedirect: true,
  experimental: {
    // Dev rewrites proxy request bodies (tus PATCH chunks of 16 MB, admin APK uploads up to
    // APK_MAX_BYTES = 95 MB); Next truncates proxied bodies above this size (default 10 MB).
    // In production Cloudflare routes /api and /files to the backend directly.
    proxyClientMaxBodySize: '100mb',
  },
  // Local dev only: in production Cloudflare Tunnel routes /api/* and /files/* to the backend.
  async rewrites() {
    return isDev
      ? [
          { source: '/api/:path*', destination: `${backend}/api/:path*` },
          { source: '/files/:path*', destination: `${tusd}/files/:path*` },
        ]
      : [];
  },
  async headers() {
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
    ];
    if (!isDev) security.push({ key: 'Content-Security-Policy', value: csp });
    return [{ source: '/:path*', headers: security }];
  },
};

export default withNextIntl(config);
