'use client';

import { useQuery } from '@tanstack/react-query';
import { PlayCircle, SearchX } from 'lucide-react';
import Link from 'next/link';
import { searchQuery, Snippet, type SearchHit } from '@/features/full-text-search';
import { ConceptChip } from '@/entities/concept';
import { formatClock } from '@/shared/lib';
import { Badge, EmptyState, Notice, SkeletonList, type Tone } from '@/shared/ui';

const MATCH: Record<SearchHit['matchedBy'][number], { label: string; tone: Tone }> = {
  semantic: { label: 'Significado', tone: 'info' },
  keyword: { label: 'Palabras', tone: 'neutral' },
  term: { label: 'Término exacto', tone: 'accent' },
  title: { label: 'Título', tone: 'success' },
};

/**
 * Hybrid search results: matching concepts first, then ranked lecture moments (each links to the
 * session at that second) with the branches that found them.
 */
export function SearchResults({ q }: { q: string }) {
  const result = useQuery(searchQuery(q));
  if (q.trim().length < 2) return <Notice tone="info">Escribe al menos 2 caracteres.</Notice>;
  if (result.isPending) return <SkeletonList rows={5} className="h-24" label="Buscando…" />;
  if (result.isError) return <Notice tone="danger">No se pudo buscar.</Notice>;
  const { hits, concepts, terms, degraded } = result.data;

  return (
    <div className="flex flex-col gap-6">
      {degraded.includes('semantic') && <Notice tone="warn">La búsqueda por significado no está disponible ahora; se muestran coincidencias por palabras y términos.</Notice>}
      {(concepts.length > 0 || terms.length > 0) && (
        <section aria-label="Conceptos" className="flex flex-col gap-3">
          {terms.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
              Términos reconocidos:
              {terms.map((t) => (
                <code key={t} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-ink">
                  {t}
                </code>
              ))}
            </p>
          )}
          {concepts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {concepts.map((c) => (
                <ConceptChip key={c.id} concept={{ id: c.id, canonicalName: c.canonicalName, kind: c.kind as never }} />
              ))}
            </div>
          )}
        </section>
      )}
      {hits.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Sin resultados para «${q}»`}>
          Prueba con otra palabra, un número de parte o una frase entre comillas.
        </EmptyState>
      ) : (
        <ol className="flex flex-col gap-3">
          {hits.map((hit) => {
            const seconds = hit.segment ? Math.floor(hit.segment.startMs / 1000) : 0;
            return (
              <li key={hit.chunkId ?? `${hit.sessionId}-${hit.segment?.idx ?? 'title'}`}>
                <Link href={`/sessions/${hit.sessionId}${hit.segment ? `?t=${seconds}` : ''}`} className="lift group flex gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
                  <span className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                    <PlayCircle className="size-6 text-accent transition-transform duration-150 group-hover:scale-110" aria-hidden />
                    <span className="font-mono text-[11px] tabular-nums text-muted">{hit.segment ? formatClock(hit.segment.startMs) : '—'}</span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="truncate text-xs text-muted">
                      {hit.topic.name} · <span className="font-medium text-ink">{hit.sessionTitle}</span>
                    </span>
                    <span className="leading-relaxed">
                      <Snippet value={hit.snippet} />
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {hit.matchedBy.map((m) => (
                        <Badge key={m} tone={MATCH[m].tone}>
                          {MATCH[m].label}
                        </Badge>
                      ))}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
