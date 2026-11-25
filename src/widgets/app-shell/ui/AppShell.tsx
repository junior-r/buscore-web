'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { SignOutButton } from '@/features/auth';
import { SearchBox } from '@/features/full-text-search';
import { viewerQuery } from '@/entities/viewer';
import { useSseConnected } from '@/shared/lib';

/** Signed-in layout: header with search and account. No session → /sign-in?next=… */
export function AppShell({ children, searchInitial }: { children: ReactNode; searchInitial?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const viewer = useQuery(viewerQuery());
  const live = useSseConnected();

  useEffect(() => {
    if (viewer.data === null) router.replace(`/sign-in?next=${encodeURIComponent(pathname ?? "/")}`);
  }, [viewer.data, pathname, router]);

  if (!viewer.data) {
    return <p className="p-8 text-sm text-zinc-500">{viewer.isError ? 'No se pudo conectar con el servidor.' : 'Cargando…'}</p>;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <Link href="/" className="font-semibold tracking-tight">
            BusCore
          </Link>
          <SearchBox key={searchInitial} initial={searchInitial} />
          <Link href="/concepts" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
            Conceptos
          </Link>
          {viewer.data.permissions.includes('study:use') && (
            <Link href="/study" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
              Repasar
            </Link>
          )}
          <Link href="/ask" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
            Preguntar
          </Link>
          {viewer.data.permissions.includes('system:read') && (
            <>
              <Link href="/admin/concepts" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
                Revisión
              </Link>
              <Link href="/admin/ai" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
                IA
              </Link>
            </>
          )}
          {viewer.data.permissions.includes('audio:upload') && (
            <Link href="/upload" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
              Subir clase
            </Link>
          )}
          {viewer.data.permissions.includes('apk:download') && (
            <Link href="/downloads" className="shrink-0 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white">
              App Android
            </Link>
          )}
          <span
            title={live ? 'Actualizaciones en vivo conectadas' : 'Sin conexión en vivo: se actualiza cada pocos segundos'}
            className={`h-2 w-2 shrink-0 rounded-full ${live ? 'bg-emerald-500' : 'bg-zinc-400'}`}
          />
          <span className="hidden text-sm text-zinc-600 sm:inline dark:text-zinc-300">{viewer.data.displayName}</span>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
