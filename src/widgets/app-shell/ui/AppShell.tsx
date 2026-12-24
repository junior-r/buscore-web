'use client';

import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { SignOutButton } from '@/features/auth';
import { SearchBox } from '@/features/full-text-search';
import { LocaleSwitch } from '@/features/locale-switch';
import { ThemeSwitch } from '@/features/theme-switch';
import { viewerQuery, type Viewer } from '@/entities/viewer';
import { useSseConnected } from '@/shared/lib';
import { AnimatePresence, BrandMark, ease, m, Skeleton, Wordmark } from '@/shared/ui';
import { isActive, visibleNav, type NavGroup, type NavItem } from '../model/nav';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

function LiveDot({ withLabel }: { withLabel?: boolean }) {
  const live = useSseConnected();
  const t = useTranslations('nav');
  return (
    <span
      title={live ? t('liveOnHint') : t('liveOffHint')}
      className="inline-flex items-center gap-2 text-xs text-muted"
    >
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-fresh opacity-60" />}
        <span className={`relative inline-flex size-2 rounded-full ${live ? 'bg-fresh' : 'bg-line-strong'}`} />
      </span>
      {withLabel && (live ? t('liveOn') : t('liveOff'))}
    </span>
  );
}

function SideLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const t = useTranslations('nav.items');
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-150 ${
        active ? 'bg-accent-soft text-accent-strong' : 'text-muted hover:bg-surface-2 hover:text-ink'
      }`}
    >
      {active && <m.span layoutId={onNavigate ? 'side-active-sheet' : 'side-active'} aria-hidden className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-accent" />}
      <item.Icon className="size-[18px] shrink-0 transition-transform duration-150 group-hover:scale-110" aria-hidden />
      {t(item.label)}
    </Link>
  );
}

function NavGroups({ groups, pathname, onNavigate }: { groups: NavGroup[]; pathname: string; onNavigate?: () => void }) {
  const t = useTranslations('nav');
  return (
    <nav aria-label={t('main')} className="flex flex-col gap-6">
      {groups.map((g) => (
        <div key={g.label} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted/80">{t(`groups.${g.label}`)}</p>
          {g.items.map((item) => (
            <SideLink key={item.href} item={item} active={isActive(item.href, pathname)} onNavigate={onNavigate} />
          ))}
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ viewer }: { viewer: Viewer }) {
  const t = useTranslations('nav');
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-fresh text-xs font-semibold text-accent-ink">
        {initials(viewer.displayName)}
      </span>
      <Link href="/account" title={t('account')} className="min-w-0 flex-1 truncate rounded-sm text-sm font-medium hover:text-accent">
        {viewer.displayName}
      </Link>
      <SignOutButton />
    </div>
  );
}

/** Phone: the "Más" sheet with every link, theme and account. */
function MoreSheet({ open, onClose, groups, pathname, viewer }: { open: boolean; onClose: () => void; groups: NavGroup[]; pathname: string; viewer: Viewer }) {
  const t = useTranslations('nav');
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t('menu')}>
          <m.button
            type="button"
            aria-label={t('closeMenu')}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={ease}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <m.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 600) && onClose()}
            className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col gap-5 overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-pop">
            <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" aria-hidden />
            <div className="flex items-center justify-between">
              <Wordmark />
              <button type="button" onClick={onClose} aria-label={t('closeMenu')} className="step flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <NavGroups groups={groups} pathname={pathname} onNavigate={onClose} />
            <div className="flex flex-col gap-4 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <LiveDot withLabel />
                <div className="flex items-center gap-2">
                  <LocaleSwitch />
                  <ThemeSwitch compact />
                </div>
              </div>
              <UserBlock viewer={viewer} />
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function ShellSkeleton({ failed }: { failed: boolean }) {
  const t = useTranslations('nav');
  return (
    <div className="flex min-h-dvh items-center justify-center p-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <BrandMark className={`size-12 ${failed ? '' : 'animate-pulse'}`} />
        {failed ? <p className="text-sm text-muted">{t('serverUnreachable')}</p> : <Skeleton className="h-2 w-32 rounded-full" />}
      </div>
    </div>
  );
}

/**
 * Signed-in layout. Desktop: sidebar + top search bar. Phone: top search bar + bottom tab bar with
 * a "Más" sheet. No session → /sign-in?next=…
 */
export function AppShell({ children, searchInitial }: { children: ReactNode; searchInitial?: string }) {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const viewer = useQuery(viewerQuery());
  const [more, setMore] = useState(false);
  const t = useTranslations('nav');
  const closeMore = useCallback(() => setMore(false), []);

  useEffect(() => {
    if (viewer.data === null) router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [viewer.data, pathname, router]);

  if (!viewer.data) return <ShellSkeleton failed={viewer.isError} />;

  const groups = visibleNav(viewer.data.permissions);
  const tabs = groups.flatMap((g) => g.items).filter((i) => i.tab);
  const tabActive = tabs.some((t) => isActive(t.href, pathname));

  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#main" className="sr-only z-50 rounded-md bg-accent px-4 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {t('skip')}
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-8 border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link href="/" className="px-2" aria-label={t('home')}>
          <Wordmark />
        </Link>
        <div className="flex-1 overflow-y-auto">
          <NavGroups groups={groups} pathname={pathname} />
        </div>
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <LiveDot withLabel />
            <ThemeSwitch compact />
          </div>
          <div className="px-1">
            <LocaleSwitch />
          </div>
          <UserBlock viewer={viewer.data} />
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label={t('home')} className="lg:hidden">
            <BrandMark className="size-9" />
          </Link>
          <SearchBox key={searchInitial} initial={searchInitial} />
          <span className="lg:hidden">
            <LiveDot />
          </span>
        </div>
      </header>

      <main id="main" key={pathname} className="mx-auto w-full max-w-6xl animate-enter px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
        {children}
      </main>

      <nav aria-label={t('tabs')} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <ul className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
          {tabs.map((tab) => {
            const active = isActive(tab.href, pathname);
            return (
              <li key={tab.href}>
                <Link href={tab.href} aria-current={active ? 'page' : undefined} className="group flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium">
                  <span className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${active ? 'text-accent-strong' : 'text-muted group-active:scale-90'}`}>
                    {active && <m.span layoutId="tab-active" aria-hidden className="absolute inset-0 rounded-full bg-accent-soft" />}
                    <tab.Icon className="relative size-5" aria-hidden />
                  </span>
                  <span className={active ? 'text-ink' : 'text-muted'}>{t(`items.${tab.label}`)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more} className="group flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium">
              <span className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${!tabActive ? 'text-accent-strong' : 'text-muted group-active:scale-90'}`}>
                {!tabActive && <m.span layoutId="tab-active" aria-hidden className="absolute inset-0 rounded-full bg-accent-soft" />}
                <LayoutGrid className="relative size-5" aria-hidden />
              </span>
              <span className={!tabActive ? 'text-ink' : 'text-muted'}>{t('more')}</span>
            </button>
          </li>
        </ul>
      </nav>

      <MoreSheet open={more} onClose={closeMore} groups={groups} pathname={pathname} viewer={viewer.data} />
    </div>
  );
}
