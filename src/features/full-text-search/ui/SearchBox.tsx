'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

/** Search form; results live at /search?q=… (shareable, back-button friendly). */
export function SearchBox({ initial = '' }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim().length >= 2) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <form role="search" onSubmit={submit} className="flex min-w-0 flex-1">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder='Buscar en las clases: diodo, "fase VCORE", MOSFET -audio'
        aria-label="Buscar en las transcripciones"
        className="w-full min-w-0 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700"
      />
    </form>
  );
}
