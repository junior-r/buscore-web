'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CONCEPT_KIND_LABELS, ConceptChip, conceptListQuery, type ConceptKind } from '@/entities/concept';
import { AppShell } from '@/widgets/app-shell';

/** Every concept extracted from the lectures the viewer may read, filterable by name and kind. */
export function ConceptsPage() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ConceptKind | ''>('');
  const list = useQuery(conceptListQuery(q.trim(), kind || undefined));
  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-semibold">Conceptos</h1>
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar: MOSFET, fase, PP3V3_S5…" aria-label="Filtrar conceptos" className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700" />
          <select value={kind} onChange={(e) => setKind(e.target.value as ConceptKind | '')} aria-label="Tipo" className="rounded-md border border-zinc-300 bg-transparent px-2 py-1.5 text-sm dark:border-zinc-700">
            <option value="">Todos los tipos</option>
            {Object.entries(CONCEPT_KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {list.isPending ? (
          <p className="text-sm text-zinc-500">Cargando…</p>
        ) : list.isError ? (
          <p className="text-sm text-red-600">No se pudieron cargar los conceptos.</p>
        ) : list.data.length === 0 ? (
          <p className="text-sm text-zinc-500">Aún no hay conceptos: aparecen cuando una clase termina de analizarse.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.data.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                <ConceptChip concept={c} />
                <p className="text-zinc-600 dark:text-zinc-300">{c.definition}</p>
                <p className="text-xs text-zinc-500">
                  {c.mentionCount} menciones en {c.sessionCount} clase{c.sessionCount === 1 ? '' : 's'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
