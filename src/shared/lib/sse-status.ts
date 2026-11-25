import { useSyncExternalStore } from 'react';

/**
 * Whether the live event stream (SSE) is connected. Queries poll only while it is not
 * (web CLAUDE.md §4). Set by the app's SseBridge; read anywhere.
 */
let connected = false;
const listeners = new Set<() => void>();

export function setSseConnected(value: boolean): void {
  if (value === connected) return;
  connected = value;
  listeners.forEach((l) => l());
}

export const isSseConnected = () => connected;

export function useSseConnected(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => connected,
    () => false,
  );
}
