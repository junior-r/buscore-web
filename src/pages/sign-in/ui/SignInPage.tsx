import { AudioLines, BookOpenCheck, Search } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PasskeySignIn, SignInForm } from '@/features/auth';
import { LocaleSwitch } from '@/features/locale-switch';
import { ThemeSwitch } from '@/features/theme-switch';
import { Wordmark } from '@/shared/ui';

const POINTS = [
  { Icon: AudioLines, key: 'point1' },
  { Icon: Search, key: 'point2' },
  { Icon: BookOpenCheck, key: 'point3' },
] as const;

export async function SignInPage({ next, email }: { next?: string; email?: string }) {
  const t = await getTranslations('signIn');
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="traces relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface-2 p-12 lg:flex">
        <Wordmark />
        <div className="flex max-w-md animate-enter flex-col gap-8">
          <h1 className="text-4xl font-semibold leading-tight">
            {t.rich('headline', {
              accent: (chunks) => <span className="bg-gradient-to-r from-accent to-fresh bg-clip-text text-transparent">{chunks}</span>,
            })}
          </h1>
          <ul className="flex flex-col gap-4">
            {POINTS.map(({ Icon, key }) => (
              <li key={key} className="flex items-start gap-3 text-muted">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-card">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="pt-1.5 text-sm">{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted">{t('footer')}</p>
      </aside>

      <main className="relative flex flex-col items-center justify-center gap-8 px-5 py-12">
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <LocaleSwitch />
          <ThemeSwitch compact />
        </div>
        <div className="flex w-full max-w-sm animate-enter flex-col gap-8">
          <div className="flex flex-col gap-3">
            <span className="lg:hidden">
              <Wordmark />
            </span>
            <h2 className="text-2xl font-semibold">{t('title')}</h2>
            <p className="text-sm text-muted">{t('intro')}</p>
          </div>
          <SignInForm next={next} email={email} />
          <PasskeySignIn next={next} />
        </div>
      </main>
    </div>
  );
}
