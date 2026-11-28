'use client';

import { useEffect, useRef } from 'react';

const EVENT = 'buscore:seek';

/**
 * Asks the session player on this page to play from `ms` (class audio time). Visuals (timeline,
 * component cards, concept map) live in other slices and must not import the player.
 */
export function requestSeek(ms: number): void {
  window.dispatchEvent(new CustomEvent<number>(EVENT, { detail: Math.max(0, Math.round(ms)) }));
}

/** The player subscribes here; the latest handler is always used. */
export function useSeekRequests(handler: (ms: number) => void): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const onSeek = (e: Event) => latest.current((e as CustomEvent<number>).detail);
    window.addEventListener(EVENT, onSeek);
    return () => window.removeEventListener(EVENT, onSeek);
  }, []);
}
