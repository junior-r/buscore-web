'use client';

import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatClock, requestSeek } from '@/shared/lib';
import type { ComponentsContent } from '../api/schematic.queries';
import { packageFor } from '../model/parts';
import { ComponentSymbol } from './ComponentSymbol';
import { Part3dButton, PartThumb } from './PartPreview';

/**
 * Study cards for the class's most critical components: schematic symbol, what the part looks like
 * on a board (open it in 3D to take it apart), and a jump to where it was explained.
 */
export function KeyComponentsView({ content }: { content: ComponentsContent }) {
  const t = useTranslations('diagrams');
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {content.components.map((c, i) => {
        const pkg = packageFor({ package: c.package, symbol: c.symbol, type: 'COMPONENT' });
        return (
          <li key={`${c.name}-${i}`} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
            <header className="flex items-start gap-3">
              <span className="flex h-12 w-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
                <ComponentSymbol kind={c.symbol} className="h-9 w-14" />
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="font-semibold leading-snug">{c.name}</h4>
                {c.partNumber && <p className="font-mono text-xs text-muted">{c.partNumber}</p>}
              </div>
              <PartThumb pkg={pkg} className="size-16 shrink-0" />
            </header>
            <Part3dButton pkg={pkg} label={c.partNumber ?? c.name} className="self-start" />
            <dl className="grid gap-2 text-sm">
              <Row label={t('components.role')} value={c.role} />
              <Row label={t('components.why')} value={c.whyCritical} strong />
              <Row label={t('components.values')} value={c.typicalValues} />
              <Row label={t('components.symptoms')} value={c.failureSymptoms} />
              <Row label={t('components.test')} value={c.howToTest} />
            </dl>
            <button
              type="button"
              onClick={() => requestSeek(c.startMs)}
              className="step mt-auto flex items-start gap-2 rounded-lg bg-surface-2 p-2.5 text-left text-xs text-muted hover:text-ink"
              aria-label={t('jumpTo', { time: formatClock(c.startMs) })}
            >
              <Play className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
              <span>
                <span className="font-mono tabular-nums text-accent-strong">{formatClock(c.startMs)}</span> «{c.evidence.quote}»
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string | null; strong?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{label}</dt>
      <dd className={strong ? 'font-medium' : undefined}>{value}</dd>
    </div>
  );
}
