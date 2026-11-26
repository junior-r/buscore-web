'use client';

import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Kbd } from '@/shared/ui';

/** Search form; results live at /search?q=… (shareable, back-button friendly). "/" or Ctrl/⌘ K focuses it. */
export function SearchBox({ initial = '' }: { initial?: string }) {
  const router = useRouter();
  const t = useTranslations('search');
  const [q, setQ] = useState(initial);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      input.current?.blur();
    }
  };
  return (
    <form role="search" onSubmit={submit} className="group relative flex min-w-0 flex-1">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent" />
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('placeholder')}
        aria-label={t('label')}
        className="h-10 w-full min-w-0 rounded-full border border-line bg-surface-2 pl-9 pr-3 text-sm text-ink transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted/80 hover:border-line-strong focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/15 sm:pr-16"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 group-focus-within:hidden sm:block">
        <Kbd>{t('shortcut')}</Kbd>
      </span>
    </form>
  );
}
