'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { formatClock, requestSeek } from '@/shared/lib';
import { conceptMapQuery } from '../api/schematic.queries';
import type { PackageId } from '../model/parts';
import { ComponentSymbol, type ComponentSymbolKind } from './ComponentSymbol';
import { Part3dButton, PartThumb } from './PartPreview';

export interface PieceLink {
  readonly id: string;
  readonly label: string;
  /** "alimenta a", "envía señal a" … */
  readonly relation: string;
  readonly note: string | null;
}

/** Everything the panel shows about one piece (texts already localized by the caller). */
export interface PieceInfo {
  readonly label: string;
  readonly typeLabel: string;
  readonly value: string | null;
  /** Simulation state of the piece in the current step ("en alto"), when it has one. */
  readonly state: string | null;
  readonly symbol: ComponentSymbolKind | null;
  /** What it is physically (drawn in 3D). */
  readonly package: PackageId;
  readonly role: string | null;
  readonly notes: string | null;
  /** Value shown in the current step. */
  readonly reading: string | null;
  /** Extra line (e.g. the sequence steps that change this piece). */
  readonly extra: string | null;
  readonly outgoing: readonly PieceLink[];
  readonly incoming: readonly PieceLink[];
  /** The class's own words about the piece and when they were said (null time: no seek). */
  readonly quote: { readonly text: string; readonly startMs: number | null } | null;
  readonly conceptName: string | null;
}

/**
 * Side panel of an inspectable piece: what it is, its value, how it connects (tap a link to move
 * to that piece), what the class said and a jump to that moment. A piece linked to a concept also
 * shows the concept's definition, its first mention and a link to the concept page.
 */
export function PieceInspector({ piece, sessionId, onSelect }: { piece: PieceInfo; sessionId: string; onSelect: (id: string) => void }) {
  const t = useTranslations('diagrams');
  const concepts = useQuery({ ...conceptMapQuery(sessionId), enabled: piece.conceptName !== null });
  const concept = piece.conceptName ? concepts.data?.nodes.find((c) => c.name.toLowerCase() === piece.conceptName!.toLowerCase()) : undefined;
  // The piece's own quote wins; otherwise the concept's first mention.
  const jumpMs = piece.quote?.startMs ?? concept?.firstMs ?? null;

  return (
    <section aria-label={t('interactive.inspector', { piece: piece.label })} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 animate-enter">
      <header className="flex items-start gap-3">
        {piece.symbol && (
          <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
            <ComponentSymbol kind={piece.symbol} className="h-7 w-11" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-1">
          <h4 className="font-semibold">{piece.label}</h4>
          <span className="text-xs text-muted">{piece.typeLabel}</span>
          {piece.value && <span className="font-mono text-xs text-accent-strong">{piece.value}</span>}
        </div>
        {piece.state && <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{piece.state}</span>}
      </header>
      <div className="flex items-center gap-3 rounded-lg bg-surface-2 p-2">
        <PartThumb pkg={piece.package} className="size-20 shrink-0" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <p className="text-xs text-muted">{t('part3d.onBoard')}</p>
          <Part3dButton pkg={piece.package} label={piece.label} />
        </div>
      </div>
      {piece.reading && (
        <p className="text-sm">
          <span className="text-muted">{t('sim.reading')} </span>
          <span className="font-mono font-medium text-accent-strong">{piece.reading}</span>
        </p>
      )}
      {piece.role && <p className="text-sm">{piece.role}</p>}
      {piece.notes && <p className="text-sm text-muted">{piece.notes}</p>}
      {!piece.role && concept && <p className="text-sm">{concept.definition}</p>}
      {(piece.outgoing.length > 0 || piece.incoming.length > 0) && (
        <dl className="grid gap-2 text-sm">
          {piece.outgoing.length > 0 && <Links title={t('interactive.outgoing')} icon="out" links={piece.outgoing} onSelect={onSelect} />}
          {piece.incoming.length > 0 && <Links title={t('interactive.incoming')} icon="in" links={piece.incoming} onSelect={onSelect} />}
        </dl>
      )}
      {piece.extra && <p className="text-xs text-muted">{piece.extra}</p>}
      {piece.quote && <blockquote className="border-l-2 border-accent pl-3 text-xs text-muted">«{piece.quote.text}»</blockquote>}
      {(jumpMs !== null || concept) && (
        <div className="flex flex-wrap gap-2">
          {jumpMs !== null && (
            <button
              type="button"
              onClick={() => requestSeek(jumpMs)}
              className="step inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-strong hover:bg-accent hover:text-accent-ink"
            >
              <Play className="size-3.5" aria-hidden />
              {t('jumpTo', { time: formatClock(jumpMs) })}
            </button>
          )}
          {concept && (
            <Link href={`/concepts/${concept.id}`} className="draw self-center text-xs text-muted hover:text-ink">
              {t('interactive.openConcept')}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function Links({ title, icon, links, onSelect }: { title: string; icon: 'in' | 'out'; links: readonly PieceLink[]; onSelect: (id: string) => void }) {
  const Icon = icon === 'out' ? ArrowRight : ArrowLeft;
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{title}</dt>
      <dd>
        <ul className="flex flex-col gap-1">
          {links.map((l, i) => (
            <li key={`${l.id}-${i}`}>
              <button type="button" onClick={() => onSelect(l.id)} className="group inline-flex items-center gap-1.5 text-left hover:text-accent-strong">
                <Icon className="size-3.5 shrink-0 text-muted group-hover:text-accent" aria-hidden />
                <span className="text-muted">{l.relation}</span>
                <span className="font-medium">{l.label}</span>
                {l.note && <span className="text-xs text-muted">({l.note})</span>}
              </button>
            </li>
          ))}
        </ul>
      </dd>
    </div>
  );
}
