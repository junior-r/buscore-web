'use client';

import { Download, Maximize, Minus, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Skeleton } from '@/shared/ui';
import { fitView, pinch, zoomAt, type View } from '../model/pan-zoom';
import { useMermaidSvg } from './use-mermaid-svg';

/**
 * Full-screen viewer for one diagram, like a photo gallery: drag to pan, wheel / pinch / buttons /
 * keys (+ − 0) to zoom, Esc to close, download as SVG. Native <dialog> (focus trap, inert page).
 */
export function DiagramViewer({ open, onClose, source, title }: { open: boolean; onClose: () => void; source: string; title: string }) {
  const t = useTranslations('diagrams');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-label={title}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-ink backdrop:bg-ink/60"
    >
      {open && <Stage source={source} title={title} onClose={onClose} labels={{ zoomIn: t('zoomIn'), zoomOut: t('zoomOut'), reset: t('zoomReset'), download: t('download'), close: t('close'), hint: t('viewerHint') }} />}
    </dialog>
  );
}

interface Labels {
  zoomIn: string;
  zoomOut: string;
  reset: string;
  download: string;
  close: string;
  hint: string;
}

function Stage({ source, title, onClose, labels }: { source: string; title: string; onClose: () => void; labels: Labels }) {
  const { svg, failed } = useMermaidSvg(source);
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef<{ distance: number; cx: number; cy: number } | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });

  const fit = useCallback(() => {
    const svgEl = content.current?.querySelector('svg');
    const b = box.current?.getBoundingClientRect();
    if (!svgEl || !b) return;
    const vb = svgEl.viewBox.baseVal;
    const w = vb?.width || svgEl.getBoundingClientRect().width;
    const h = vb?.height || svgEl.getBoundingClientRect().height;
    svgEl.setAttribute('width', String(w));
    svgEl.setAttribute('height', String(h));
    svgEl.style.maxWidth = 'none';
    setView(fitView(w, h, b.width, b.height));
  }, []);

  useLayoutEffect(() => {
    if (svg) fit();
  }, [svg, fit]);

  const zoom = (factor: number, px?: number, py?: number) => {
    const b = box.current?.getBoundingClientRect();
    setView((v) => zoomAt(v, factor, px ?? (b ? b.width / 2 : 0), py ?? (b ? b.height / 2 : 0)));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') zoom(1.25);
      else if (e.key === '-') zoom(0.8);
      else if (e.key === '0') fit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Wheel needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const b = el.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const local = (e: ReactPointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const onDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    last.current = null;
  };
  const onMove = (e: ReactPointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = local(e);
    pointers.current.set(e.pointerId, now);
    const [a, b] = [...pointers.current.values()];
    if (pointers.current.size >= 2 && a && b) {
      const p = pinch(a, b);
      const before = last.current;
      last.current = p;
      // Zoom around the fingers' midpoint, then follow the midpoint as it moves.
      if (before && before.distance > 0)
        setView((v) => {
          const z = zoomAt(v, p.distance / before.distance, p.cx, p.cy);
          return { ...z, x: z.x + p.cx - before.cx, y: z.y + p.cy - before.cy };
        });
      return;
    }
    setView((v) => ({ ...v, x: v.x + now.x - prev.x, y: v.y + now.y - prev.y }));
  };
  const onUp = (e: ReactPointerEvent) => {
    pointers.current.delete(e.pointerId);
    last.current = null;
  };

  const download = () => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'diagrama'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tool = 'step flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-2';
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <h2 className="min-w-0 flex-1 truncate px-2 font-semibold">{title}</h2>
        <button type="button" className={tool} onClick={() => zoom(0.8)} aria-label={labels.zoomOut} title={labels.zoomOut}>
          <Minus className="size-5" aria-hidden />
        </button>
        <span className="hidden w-14 text-center font-mono text-xs tabular-nums text-muted sm:block">{Math.round(view.scale * 100)} %</span>
        <button type="button" className={tool} onClick={() => zoom(1.25)} aria-label={labels.zoomIn} title={labels.zoomIn}>
          <Plus className="size-5" aria-hidden />
        </button>
        <button type="button" className={tool} onClick={fit} aria-label={labels.reset} title={labels.reset}>
          <Maximize className="size-5" aria-hidden />
        </button>
        <button type="button" className={`${tool} hidden sm:flex`} onClick={download} aria-label={labels.download} title={labels.download}>
          <Download className="size-5" aria-hidden />
        </button>
        <button type="button" className={tool} onClick={onClose} aria-label={labels.close} title={labels.close}>
          <X className="size-5" aria-hidden />
        </button>
      </header>
      <div
        ref={box}
        className="relative flex-1 cursor-grab touch-none select-none overflow-hidden bg-[radial-gradient(var(--line)_1px,transparent_1px)] [background-size:22px_22px] active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => {
          const p = local(e as unknown as ReactPointerEvent);
          zoom(1.6, p.x, p.y);
        }}
      >
        {failed && <pre className="m-4 overflow-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">{source}</pre>}
        {!svg && !failed && <Skeleton className="m-6 h-[60%] w-[calc(100%-3rem)] rounded-xl" />}
        {svg && (
          <div
            ref={content}
            role="img"
            aria-label={title}
            className="absolute left-0 top-0 origin-top-left will-change-transform"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
        <p className="pointer-events-none absolute inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] text-center text-xs text-muted">{labels.hint}</p>
      </div>
    </div>
  );
}
