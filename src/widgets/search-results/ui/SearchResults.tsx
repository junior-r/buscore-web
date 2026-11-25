'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { searchQuery, Snippet, type SearchHit } from '@/features/full-text-search';
import { ConceptChip } from '@/entities/concept';
import { formatClock } from '@/shared/lib';

const MATCH_LABELS: Record<SearchHit['matchedBy'][number], string> = {
  semantic: 'Significado',
  keyword: 'Palabras',
  term: 'Término exacto',
  title: 'Título',
};

/**
 * Hybrid search results: matching concepts first, then ranked lecture moments (each links to the
 * session at that second) with the branches that found them.
 */
export function SearchResults({ q }: { q: string }) {
  const result = useQuery(searchQuery(q));
  if (q.trim().length < 2) return <p className="text-sm text-zinc-500">Escribe al menos 2 caracteres.</p>;
  if (result.isPending) return <p className="text-sm text-zinc-500">Buscando…</p>;
  if (result.isError) return <p className="text-sm text-red-600">No se pudo buscar.</p>;
  const { hits, concepts, terms, degraded } = result.data;

  return (
    <div className="flex flex-col gap-4">
      {terms.length > 0 && (
        <p className="text-xs text-zinc-500">
          Términos reconocidos: {terms.map((t) => <code key={t} className="mx-0.5 rounded bg-zinc-100 px-1 dark:bg-zinc-800">{t}</code>)}
        </p>
      )}
      {degraded.includes('semantic') && (
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          La búsqueda por significado no está disponible ahora; se muestran coincidencias por palabras y términos.
        </p>
      )}
      {concepts.length > 0 && (
        <section aria-label="Conceptos" className="flex flex-wrap gap-2">
          {concepts.map((c) => (
            <ConceptChip key={c.id} concept={{ id: c.id, canonicalName: c.canonicalName, kind: c.kind as never }} />
          ))}
        </section>
      )}
      {hits.length === 0 ? (
        <p className="text-sm text-zinc-500">Sin resultados para «{q}».</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {hits.map((hit) => {
            const seconds = hit.segment ? Math.floor(hit.segment.startMs / 1000) : 0;
            return (
              <li key={hit.chunkId ?? `${hit.sessionId}-${hit.segment?.idx ?? 'title'}`} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <Link href={`/sessions/${hit.sessionId}${hit.segment ? `?t=${seconds}` : ''}`} className="flex flex-col gap-1 hover:underline">
                  <span className="text-sm text-zinc-500">
                    {hit.topic.name} · {hit.sessionTitle}
                    {hit.segment ? ` · ${formatClock(hit.segment.startMs)}` : ' · título'}
                  </span>
                  <Snippet value={hit.snippet} />
                </Link>
                <div className="mt-2 flex flex-wrap gap-1">
                  {hit.matchedBy.map((m) => (
                    <span key={m} className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {MATCH_LABELS[m]}
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
