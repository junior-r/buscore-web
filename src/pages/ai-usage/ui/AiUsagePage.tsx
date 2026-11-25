'use client';

import { useQuery } from '@tanstack/react-query';
import { aiUsageQuery } from '@/entities/ai-usage';
import { AppShell } from '@/widgets/app-shell';

const PROVIDER: Record<string, string> = { openrouter: 'OpenRouter (:free)', 'claude-cli': 'Claude Code (suscripción)' };
const when = (iso: string) => new Date(iso).toLocaleString('es');

/** AI gateway status for the owner: breakers, quota blocks, daily ledger and latest calls (metadata only). */
export function AiUsagePage() {
  const usage = useQuery(aiUsageQuery());
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-lg font-semibold">Uso de IA</h1>
          <p className="text-sm text-zinc-500">Costo extra: $0. OpenRouter solo modelos :free; Claude Code con la suscripción (el costo mostrado es una estimación, no se cobra).</p>
        </div>
        {usage.isPending ? (
          <p className="text-sm text-zinc-500">Cargando…</p>
        ) : usage.isError ? (
          <p className="text-sm text-red-600">No tienes acceso a esta vista.</p>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2">
              {usage.data.providers.map((p) => (
                <div key={p.provider} className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                  <span className="font-medium">{PROVIDER[p.provider] ?? p.provider}</span>
                  <span>
                    Estado: {p.breaker === 'CLOSED' ? 'disponible' : `en pausa (${p.breakerReason ?? p.breaker})`}
                    {p.blockedUntil && <span className="text-amber-700 dark:text-amber-400"> · cuota agotada hasta {when(p.blockedUntil)}</span>}
                  </span>
                  <span className="text-zinc-500">
                    Hoy: {p.today}
                    {p.dailyLimit > 0 && ` / ${p.dailyLimit} (reserva interactiva ${p.interactiveReserve})`}
                    {p.monthCostUsd > 0 && ` · estimación del mes US$ ${p.monthCostUsd.toFixed(2)}`}
                  </span>
                </div>
              ))}
            </section>
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Últimas llamadas</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-500">
                    <tr>
                      <th className="py-1 pr-3">Hora</th>
                      <th className="pr-3">Tarea</th>
                      <th className="pr-3">Proveedor</th>
                      <th className="pr-3">Modelo</th>
                      <th className="pr-3">Resultado</th>
                      <th className="pr-3">ms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.data.recent.map((r) => (
                      <tr key={r.id} className="border-t border-zinc-100 dark:border-zinc-800">
                        <td className="py-1 pr-3">{when(r.at)}</td>
                        <td className="pr-3">{r.task}</td>
                        <td className="pr-3">
                          {r.provider}
                          {r.fallbackFrom && <span className="text-zinc-500"> (tras {r.fallbackFrom})</span>}
                        </td>
                        <td className="pr-3">{r.modelId ?? '—'}</td>
                        <td className="pr-3">{r.status === 'SUCCEEDED' ? (r.repair ? 'ok (reparado)' : 'ok') : (r.errorClass ?? r.status)}</td>
                        <td className="pr-3">{r.latencyMs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
