'use client';

import { CircuitBoard, Cuboid, Maximize, Minimize, RotateCcw, ScanLine } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/shared/ui';
import type { PackageId } from '../model/parts';
import { InteractiveGraph, type InteractiveGraphProps } from './InteractiveGraph';
import { PartHoverCard } from './PartPreview';

// three.js is only downloaded when someone opens the board.
const BoardScene = dynamic(() => import('./three/BoardScene').then((m) => m.BoardScene), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });

type Mode = 'schematic' | 'board';

export interface CircuitStageProps extends Omit<InteractiveGraphProps, 'preview'> {
  /** Physical package of a piece (named by the AI, else from its symbol or type). */
  readonly packageOf: (id: string) => PackageId;
  readonly labelOf: (id: string) => string;
}

/**
 * The circuit two ways, sharing selection and simulation state: the schematic (symbols and
 * wires, hover a piece to see the real part) and the board in 3D (packages on a PCB with copper
 * traces). Full screen for either.
 */
export function CircuitStage(props: CircuitStageProps) {
  const t = useTranslations('diagrams.stage');
  const [mode, setMode] = useState<Mode>('schematic');
  const [camera, setCamera] = useState<'angle' | 'top'>('angle');
  const [resetKey, setResetKey] = useState(0);
  const [full, setFull] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { packageOf, labelOf, ...graph } = props;

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.();
  };

  return (
    <div ref={box} className={`flex flex-col gap-2 ${full ? 'h-dvh overflow-auto bg-bg p-4' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('label')} className="inline-flex rounded-full border border-line bg-surface-2 p-0.5 text-xs font-medium">
          {(
            [
              ['schematic', <ScanLine key="s" className="size-3.5" aria-hidden />],
              ['board', <CircuitBoard key="b" className="size-3.5" aria-hidden />],
            ] as const
          ).map(([m, icon]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors motion-reduce:transition-none ${mode === m ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}
            >
              {icon}
              {t(m)}
            </button>
          ))}
        </div>
        {mode === 'board' && (
          <>
            <button
              type="button"
              onClick={() => setCamera((c) => (c === 'top' ? 'angle' : 'top'))}
              className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink"
            >
              <Cuboid className="size-3.5" aria-hidden />
              {camera === 'top' ? t('angleView') : t('topView')}
            </button>
            <button
              type="button"
              onClick={() => setResetKey((k) => k + 1)}
              className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t('resetCamera')}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={toggleFull}
          aria-label={full ? t('exitFullscreen') : t('fullscreen')}
          title={full ? t('exitFullscreen') : t('fullscreen')}
          className="step ml-auto flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
        >
          {full ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}
        </button>
      </div>

      {mode === 'schematic' ? (
        <InteractiveGraph {...graph} preview={(id) => <PartHoverCard pkg={packageOf(id)} label={labelOf(id)} />} />
      ) : (
        <div className={`overflow-hidden rounded-lg border border-line ${full ? 'min-h-0 flex-1' : 'h-[26rem]'}`} role="group" aria-label={`${graph.label} · ${t('board')}`}>
          <BoardScene {...graph} packageOf={packageOf} labelOf={labelOf} camera={camera} resetKey={resetKey} />
        </div>
      )}
      {mode === 'board' && <p className="text-[11px] text-muted">{t('boardHint')}</p>}
    </div>
  );
}
