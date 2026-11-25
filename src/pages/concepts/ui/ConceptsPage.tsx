'use client';

import { useQuery } from '@tanstack/react-query';
import { Filter, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CONCEPT_KIND_LABELS, conceptListQuery, type ConceptKind } from '@/entities/concept';
import { EmptyState, Input, Notice, PageHeader, Select, SkeletonList } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Every concept extracted from the lectures the viewer may read, filterable by name and kind. */
export function ConceptsPage() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ConceptKind | ''>('');
  const list = useQuery(conceptListQuery(q.trim(), kind || undefined));
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Conocimiento" title="Conceptos" description="Componentes, señales, rieles y procedimientos explicados en clase, con el momento exacto de cada mención." />
        <div className="flex flex-col gap-2 sm:flex-row">
          <span className="relative flex-1">
            <Filter aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar: MOSFET, fase, PP3V3_S5…" aria-label="Filtrar conceptos" className="pl-9" />
          </span>
          <Select value={kind} onChange={(e) => setKind(e.target.value as ConceptKind | '')} aria-label="Tipo" className="sm:w-56">
            <option value="">Todos los tipos</option>
            {Object.entries(CONCEPT_KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        {list.isPending ? (
          <SkeletonList rows={6} className="h-28" label="Cargando conceptos…" />
        ) : list.isError ? (
          <Notice tone="danger">No se pudieron cargar los conceptos.</Notice>
        ) : list.data.length === 0 ? (
          <EmptyState icon={<Lightbulb />} title={q || kind ? 'Nada coincide con el filtro' : 'Aún no hay conceptos'}>
            {q || kind ? 'Prueba con otro nombre o tipo.' : 'Aparecen cuando una clase termina de analizarse.'}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.data.map((c) => (
              <li key={c.id}>
                <Link href={`/concepts/${c.id}`} className="lift flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{c.canonicalName}</span>
                    <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">{CONCEPT_KIND_LABELS[c.kind]}</span>
                  </span>
                  <span className="line-clamp-3 flex-1 text-sm text-muted">{c.definition}</span>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-accent">{c.mentionCount} menciones</span>· {c.sessionCount} clase{c.sessionCount === 1 ? '' : 's'}
                    {c.status !== 'VERIFIED' && <span className="ml-auto rounded-full bg-warn-soft px-1.5 text-[10px] font-medium text-warn">sin verificar</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
