'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { CONCEPT_KIND_LABELS, ConceptChip, conceptQuery, groundingLabel, relationLabel } from '@/entities/concept';
import { formatClock } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

/** Concept: definition, aliases, the lecture moments that explain it, relations and measurements. */
export function ConceptPage({ id }: { id: string }) {
  const concept = useQuery(conceptQuery(id));
  return (
    <AppShell>
      {concept.isPending ? (
        <p className="text-sm text-zinc-500">Cargando…</p>
      ) : concept.isError ? (
        <p className="text-sm text-red-600">No existe o no tienes acceso a este concepto.</p>
      ) : (
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <p className="text-sm text-zinc-500">
              {CONCEPT_KIND_LABELS[concept.data.kind]}
              {concept.data.status !== 'VERIFIED' && <span className="ml-2 text-amber-700 dark:text-amber-400">Sin verificar</span>}
            </p>
            <h1 className="text-2xl font-semibold">{concept.data.canonicalName}</h1>
            <p>{concept.data.definition}</p>
            {(concept.data.aliases.length > 0 || concept.data.partNumbers.length > 0) && (
              <p className="text-sm text-zinc-500">
                También: {[...concept.data.aliases, ...concept.data.partNumbers].filter((a, i, all) => a !== concept.data.canonicalName && all.indexOf(a) === i).join(' · ')}
              </p>
            )}
          </header>

          <section className="flex flex-col gap-2">
            <h2 className="font-semibold">En clase</h2>
            <ul className="flex flex-col gap-2">
              {concept.data.mentions.map((m) => (
                <li key={`${m.sessionId}-${m.segmentFrom}-${m.quote.slice(0, 20)}`} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                  <Link href={`/sessions/${m.sessionId}?t=${Math.floor(m.startMs / 1000)}`} className="flex flex-col gap-1 hover:underline">
                    <span className="text-zinc-500">
                      {m.topic.name} · {m.sessionTitle} · {formatClock(m.startMs)}
                    </span>
                    <q>{m.quote}</q>
                  </Link>
                  <span className="text-xs text-zinc-500">{groundingLabel(m.groundingScore)}</span>
                </li>
              ))}
            </ul>
          </section>

          {concept.data.relations.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Relaciones</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {concept.data.relations.map((r) => (
                  <li key={`${r.type}-${r.direction}-${r.concept.id}`} className="flex flex-wrap items-center gap-2">
                    <span className="text-zinc-500">{relationLabel(r.type, r.direction)}</span>
                    <ConceptChip concept={r.concept} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {concept.data.measurements.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Valores mencionados</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {concept.data.measurements.map((m) => (
                  <li key={`${m.sessionId}-${m.startMs}-${m.value}`}>
                    <Link href={`/sessions/${m.sessionId}?t=${Math.floor(m.startMs / 1000)}`} className="hover:underline">
                      {m.subject}: <strong>{m.value} {m.unit}</strong>
                      {m.condition ? ` (${m.condition})` : ''} · {formatClock(m.startMs)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}
    </AppShell>
  );
}
