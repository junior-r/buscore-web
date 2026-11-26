'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Gauge, PlayCircle, Quote } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ConceptChip, conceptQuery, isGrounded, relationKey } from '@/entities/concept';
import { useDescribeError } from '@/shared/i18n';
import { formatClock } from '@/shared/lib';
import { Badge, Card, Notice, SectionTitle, Skeleton } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Concept: definition, aliases, the lecture moments that explain it, relations and measurements. */
export function ConceptPage({ id }: { id: string }) {
  const t = useTranslations('concepts');
  const tn = useTranslations('nav.items');
  const describe = useDescribeError();
  const concept = useQuery(conceptQuery(id));
  return (
    <AppShell>
      <Link href="/concepts" className="draw mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {tn('concepts')}
      </Link>
      {concept.isPending ? (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">{t('loading')}</span>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : concept.isError ? (
        <Notice tone="danger">{(concept.error as { code?: string }).code === 'CONCEPT_NOT_FOUND' ? t('notFound') : describe(concept.error)}</Notice>
      ) : (
        <article className="flex flex-col gap-8">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{t(`kind.${concept.data.kind}`)}</Badge>
              {concept.data.status !== 'VERIFIED' && <Badge tone="warn">{t('unverifiedTitle')}</Badge>}
            </div>
            <h1 className="text-3xl font-semibold sm:text-4xl">{concept.data.canonicalName}</h1>
            <p className="max-w-3xl text-lg leading-relaxed text-muted">{concept.data.definition}</p>
            {(concept.data.aliases.length > 0 || concept.data.partNumbers.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                {t('also')}
                {[...concept.data.aliases, ...concept.data.partNumbers]
                  .filter((a, i, all) => a !== concept.data.canonicalName && all.indexOf(a) === i)
                  .map((a) => (
                    <code key={a} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink">
                      {a}
                    </code>
                  ))}
              </div>
            )}
          </header>

          <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
            <section className="flex flex-col gap-3" aria-labelledby="mentions-title">
              <SectionTitle>
                <span id="mentions-title">{t('inClass')}</span>
              </SectionTitle>
              <ul className="flex flex-col gap-3">
                {concept.data.mentions.map((m) => (
                  <li key={`${m.sessionId}-${m.segmentFrom}-${m.quote.slice(0, 20)}`}>
                    <Link href={`/sessions/${m.sessionId}?t=${Math.floor(m.startMs / 1000)}`} className="lift group flex gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
                      <Quote className="size-5 shrink-0 text-accent" aria-hidden />
                      <span className="flex min-w-0 flex-1 flex-col gap-2">
                        <q className="leading-relaxed">{m.quote}</q>
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                          <PlayCircle className="size-3.5 text-accent" aria-hidden />
                          <span className="font-mono tabular-nums text-accent">{formatClock(m.startMs)}</span>
                          <span className="truncate">
                            {m.topic.name} · {m.sessionTitle}
                          </span>
                          <span className="ml-auto">{isGrounded(m.groundingScore) ? t('groundingVerified') : t('groundingUnverified')}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <aside className="flex flex-col gap-6">
              {concept.data.relations.length > 0 && (
                <Card as="section" className="flex flex-col gap-3 p-4" aria-labelledby="rel-title">
                  <h2 id="rel-title" className="font-semibold">
                    {t('relations')}
                  </h2>
                  <ul className="flex flex-col gap-2.5 text-sm">
                    {concept.data.relations.map((r) => (
                      <li key={`${r.type}-${r.direction}-${r.concept.id}`} className="flex flex-col items-start gap-1">
                        <span className="text-xs text-muted">{t(relationKey(r.type, r.direction))}</span>
                        <ConceptChip concept={r.concept} />
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {concept.data.measurements.length > 0 && (
                <Card as="section" className="flex flex-col gap-3 p-4" aria-labelledby="val-title">
                  <h2 id="val-title" className="flex items-center gap-2 font-semibold">
                    <Gauge className="size-4 text-accent" aria-hidden /> {t('values')}
                  </h2>
                  <ul className="flex flex-col divide-y divide-line text-sm">
                    {concept.data.measurements.map((m) => (
                      <li key={`${m.sessionId}-${m.startMs}-${m.value}`}>
                        <Link href={`/sessions/${m.sessionId}?t=${Math.floor(m.startMs / 1000)}`} className="group flex flex-col gap-0.5 py-2">
                          <span className="text-muted">{m.subject}</span>
                          <span>
                            <strong className="font-mono text-base text-ink">
                              {m.value} {m.unit}
                            </strong>
                            {m.condition ? <span className="text-muted"> ({m.condition})</span> : null}
                            <span className="ml-2 font-mono text-xs text-accent group-hover:underline">{formatClock(m.startMs)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </aside>
          </div>
        </article>
      )}
    </AppShell>
  );
}
