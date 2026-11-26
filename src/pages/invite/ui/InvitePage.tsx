import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AcceptInviteForm } from '@/features/auth';
import { LocaleSwitch } from '@/features/locale-switch';
import { ThemeSwitch } from '@/features/theme-switch';
import { Wordmark } from '@/shared/ui';

/** Public page behind the invite link (`/invite/<token>`): create the account. */
export async function InvitePage({ token }: { token: string }) {
  const t = await getTranslations('invite');
  return (
    <main className="traces relative flex min-h-dvh flex-col items-center justify-center gap-8 px-5 py-12">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LocaleSwitch />
        <ThemeSwitch compact />
      </div>
      <div className="flex w-full max-w-sm animate-enter flex-col gap-8 rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-3">
          <Wordmark />
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted">{t('intro')}</p>
        </div>
        <AcceptInviteForm token={token} />
        <Link href="/sign-in" className="draw self-center text-sm text-muted hover:text-ink">
          {t('haveAccount')}
        </Link>
      </div>
    </main>
  );
}
