'use client';

import { useQuery } from '@tanstack/react-query';
import { Bot, Terminal } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { aiUsageQuery } from '@/entities/ai-usage';
import { Badge, Card, Notice, PageHeader, ProgressBar, SkeletonList } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const PROVIDER: Record<string, { label: 'openrouter' | 'claudeCli'; Icon: typeof Bot }> = {
  openrouter: { label: 'openrouter', Icon: Bot },
  'claude-cli': { label: 'claudeCli', Icon: Terminal },
};

/** AI gateway status for the owner: breakers, quota blocks, daily ledger and latest calls (metadata only). */
export function AiUsagePage() {
  const t = useTranslations('ai');
  const locale = useLocale();
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });
  const usage = useQuery(aiUsageQuery());
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('description')}
        />
        {usage.isPending ? (
          <SkeletonList rows={2} className="h-28" />
        ) : usage.isError ? (
          <Notice tone="danger">{t('forbidden')}</Notice>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2">
              {usage.data.providers.map((p) => {
                const known = PROVIDER[p.provider];
                const meta = { label: known ? t(known.label) : p.provider, Icon: known?.Icon ?? Bot };
                const ok = p.breaker === 'CLOSED' && !p.blockedUntil;
                return (
                  <Card key={p.provider} className="flex flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
                          <meta.Icon className="size-5" aria-hidden />
                        </span>
                        <span className="font-semibold">{meta.label}</span>
                      </span>
                      <Badge tone={ok ? 'success' : 'warn'} dot pulse={!ok}>
                        {p.breaker === 'CLOSED' ? (p.blockedUntil ? t('noQuota') : t('available')) : t('paused')}
                      </Badge>
                    </div>
                    {p.breaker !== 'CLOSED' && <p className="text-xs text-muted">{p.breakerReason ?? p.breaker}</p>}
                    {p.blockedUntil && <p className="text-xs text-warn">{t('blockedUntil', { when: when(p.blockedUntil) })}</p>}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs text-muted">
                        <span>{t('today')}</span>
                        <span className="font-mono tabular-nums">
                          {p.today}
                          {p.dailyLimit > 0 && ` / ${p.dailyLimit}`}
                        </span>
                      </div>
                      {p.dailyLimit > 0 && <ProgressBar value={p.today / p.dailyLimit} label={t('dailyUsage', { provider: meta.label })} />}
                      <p className="text-xs text-muted">
                        {p.dailyLimit > 0 && t('reserve', { count: p.interactiveReserve })}
                        {p.monthCostUsd > 0 && ` · ${t('monthCost', { cost: p.monthCostUsd.toFixed(2) })}`}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </section>
            <Card as="section" className="flex flex-col gap-3 overflow-hidden p-0">
              <h2 className="px-5 pt-5 text-lg font-semibold">{t('recent')}</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-surface-2 text-muted">
                    <tr>
                      {(['colTime', 'colTask', 'colProvider', 'colModel', 'colResult', 'colMs'] as const).map((h) => (
                        <th key={h} className="px-5 py-2.5 font-medium">
                          {t(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {usage.data.recent.map((r) => (
                      <tr key={r.id} className="border-t border-line transition-colors hover:bg-surface-2">
                        <td className="whitespace-nowrap px-5 py-2.5 text-muted">{when(r.at)}</td>
                        <td className="px-5 font-medium">{r.task}</td>
                        <td className="px-5">
                          {r.provider}
                          {r.fallbackFrom && <span className="text-muted"> {t('after', { provider: r.fallbackFrom })}</span>}
                        </td>
                        <td className="max-w-48 truncate px-5 font-mono text-muted">{r.modelId ?? '—'}</td>
                        <td className="px-5">
                          {r.status === 'SUCCEEDED' ? <Badge tone="success">{r.repair ? t('okRepaired') : t('ok')}</Badge> : <Badge tone="danger">{r.errorClass ?? r.status}</Badge>}
                        </td>
                        <td className="px-5 font-mono tabular-nums text-muted">{r.latencyMs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
