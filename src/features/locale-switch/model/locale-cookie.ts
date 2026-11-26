import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from '@/shared/i18n';

/** Per-device choice: a cookie the server reads on every request. `null` = follow the browser. */
export function writeLocaleCookie(locale: Locale | null): void {
  document.cookie =
    locale === null
      ? `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
      : `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

export function readLocaleCookie(): Locale | null {
  const value = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(LOCALE_COOKIE.length + 1);
  return value === 'es' || value === 'en' ? value : null;
}
