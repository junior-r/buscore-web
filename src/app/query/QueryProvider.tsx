'use client';

import { QueryClient, QueryClientProvider, isServer } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryDefaults } from '@/shared/config';

function makeQueryClient() {
  return new QueryClient({ defaultOptions: { queries: queryDefaults } });
}

let browserClient: QueryClient | undefined;

/** One client per request on the server, one singleton in the browser (TanStack SSR guidance). */
function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
