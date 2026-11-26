'use client';

import { Languages } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useSyncExternalStore, useTransition } from 'react';
import { LOCALES, type Locale } from '@/shared/i18n';
import { readLocaleCookie, writeLocaleCookie } from '../model/locale-cookie';

const noop = () => () => {};

/**
 * Language picker: Automatic (browser language, Spanish if unsupported), Español, English.
 * Saved per device in a cookie; the server re-renders in the new language.
 */
export function LocaleSwitch() {
  const t = useTranslations('locale');
  const router = useRouter();
  const [pending, start] = useTransition();
  const chosen = useSyncExternalStore(noop, readLocaleCookie, () => null);

  const pick = (value: string) => {
    writeLocaleCookie(value === 'auto' ? null : (value as Locale));
    start(() => router.refresh());
  };

  return (
    <label className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface-2 pl-2.5 pr-2 text-xs font-medium text-muted transition-colors hover:text-ink">
      <Languages className={`size-4 ${pending ? 'animate-pulse text-accent' : ''}`} aria-hidden />
      <span className="sr-only">{t('label')}</span>
      <select
        value={chosen ?? 'auto'}
        onChange={(e) => pick(e.target.value)}
        disabled={pending}
        className="cursor-pointer appearance-none bg-transparent pr-1 text-xs font-medium text-ink focus:outline-none"
      >
        <option value="auto">{t('auto')}</option>
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {t(l)}
          </option>
        ))}
      </select>
    </label>
  );
}
