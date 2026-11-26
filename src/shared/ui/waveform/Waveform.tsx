'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useTheme } from '@/shared/lib';
import { bucketPeaks } from './bucket';

const BAR = 3; // px per bar incl. gap
const HEIGHT = 64;

function draw(canvas: HTMLCanvasElement, bars: number[], color: string) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  canvas.width = Math.round(width * dpr);
  canvas.height = HEIGHT * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, HEIGHT);
  ctx.fillStyle = color;
  bars.forEach((v, i) => {
    const h = Math.max(1, v * HEIGHT);
    ctx.fillRect(i * BAR, (HEIGHT - h) / 2, BAR - 1, h);
  });
}

export interface WaveformProps {
  /** audiowaveform `data`: min/max pairs, 8-bit. */
  readonly peaks: readonly number[];
  /** Playback position 0…1. */
  readonly progress: number;
  readonly onSeek: (fraction: number) => void;
  /** Accessible name (localized by the caller). */
  readonly label: string;
}

/**
 * Static waveform drawn once per size/data (two canvases: base + played), so playback updates only
 * move a CSS clip instead of repainting on every timeupdate. Click, drag or arrow keys seek.
 */
export function Waveform({ peaks, progress, onSeek, label }: WaveformProps) {
  const box = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const played = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const { resolved } = useTheme();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width || !base.current || !played.current) return;
    const bars = bucketPeaks(peaks, Math.floor(width / BAR));
    const css = getComputedStyle(document.documentElement);
    draw(base.current, bars, css.getPropertyValue('--line-strong').trim() || '#b5c8c4');
    draw(played.current, bars, css.getPropertyValue('--accent').trim() || '#0a7c80');
  }, [peaks, width, resolved]);

  const fractionAt = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') onSeek(Math.min(1, progress + 0.02));
    if (e.key === 'ArrowLeft') onSeek(Math.max(0, progress - 0.02));
  };
  const pct = `${Math.min(100, Math.max(0, progress * 100))}%`;

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onKeyDown={onKey}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onSeek(fractionAt(e));
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) onSeek(fractionAt(e));
      }}
      className="relative h-16 w-full cursor-pointer touch-none select-none rounded-md "
    >
      <canvas ref={base} className="absolute inset-0 h-16 w-full" />
      <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: pct }}>
        <canvas ref={played} className="h-16" style={{ width: width || '100%' }} />
      </div>
    </div>
  );
}
