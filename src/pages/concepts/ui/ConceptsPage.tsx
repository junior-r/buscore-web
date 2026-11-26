'use client';

import { useQuery } from '@tanstack/react-query';
import { Filter, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CONCEPT_KINDS, conceptListQuery, type ConceptKind } from '@/entities/concept';
import { EmptyState, FadeIn, Input, Notice, PageHeader, Select, SkeletonList } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Every concept extracted from the lectures the viewer may read, filterable by name and kind. */
export function ConceptsPage() {
  const t = useTranslations('concepts');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ConceptKind | ''>('');
  const list = useQuery(conceptListQuery(q.trim(), kind || undefined));
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <span className="relative flex-1">
            <Filter aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('filterPlaceholder')} aria-label={t('filter')} className="pl-9" />
          </span>
          <Select value={kind} onChange={(e) => setKind(e.target.value as ConceptKind | '')} aria-label={t('kindLabel')} className="sm:w-56">
            <option value="">{t('allKinds')}</option>
            {CONCEPT_KINDS.map((value) => (
              <option key={value} value={value}>
                {t(`kind.${value}`)}
              </option>
            ))}
          </Select>
        </div>
        {list.isPending ? (
          <SkeletonList rows={6} className="h-28" label={t('loading')} />
        ) : list.isError ? (
          <Notice tone="danger">{t('loadFailed')}</Notice>
        ) : list.data.length === 0 ? (
          <EmptyState icon={<Lightbulb />} title={q || kind ? t('emptyFiltered') : t('empty')}>
            {q || kind ? t('emptyFilteredBody') : t('emptyBody')}
          </EmptyState>
        ) : (
          <FadeIn>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.data.map((c) => (
                <li key={c.id}>
                  <Link href={`/concepts/${c.id}`} className="lift flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-semibold">{c.canonicalName}</span>
                      <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">{t(`kind.${c.kind}`)}</span>
                    </span>
                    <span className="line-clamp-3 flex-1 text-sm text-muted">{c.definition}</span>
                    <span className="flex items-center gap-2 text-xs text-muted">
                      <span className="font-medium text-accent">{t('mentions', { count: c.mentionCount })}</span>· {t('sessions', { count: c.sessionCount })}
                      {c.status !== 'VERIFIED' && <span className="ml-auto rounded-full bg-warn-soft px-1.5 text-[10px] font-medium text-warn">{t('unverified')}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </FadeIn>
        )}
      </div>
    </AppShell>
  );
}
