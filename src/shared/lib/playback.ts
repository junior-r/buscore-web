'use client';

import { useSyncExternalStore } from 'react';

/**
 * Where the session player is in the class audio (ms), for visuals that follow the class (current
 * topic, active simulation step). One-way, like `seek.ts`: the player publishes, visuals read, and
 * no slice imports the player. Updates arrive at the audio element's `timeupdate` rate (~4 Hz).
 */
let nowMs = 0;
const listeners = new Set<() => void>();

export function publishPlaybackTime(ms: number): void {
  const next = Math.max(0, Math.round(ms));
  if (next === nowMs) return;
  nowMs = next;
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const snapshot = () => nowMs;
const serverSnapshot = () => 0;

/** The player's current time (0 before it plays and during server rendering). */
export function usePlaybackTime(): number {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
