'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider, isServer } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { queryDefaults } from '@/shared/config';
import { useDescribeError, type ErrorContext } from '@/shared/i18n';
import { notify } from '@/shared/ui';

declare module '@tanstack/react-query' {
  interface Register {
    /** `silent`: the screen shows this error itself. `errorContext`: screen-specific wording. */
    queryMeta: { silent?: boolean; errorContext?: ErrorContext };
    mutationMeta: { silent?: boolean; errorContext?: ErrorContext };
  }
}

type Describe = (error: unknown, context?: ErrorContext) => string;

/**
 * Global error toasts: every failed mutation, and background refetches that fail while data is
 * already on screen (a first load shows its own inline state instead). `meta.silent` opts out.
 */
function makeQueryClient(describe: { current: Describe }) {
  return new QueryClient({
    defaultOptions: { queries: queryDefaults },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silent || query.state.data === undefined) return;
        notify('error', describe.current(error, query.meta?.errorContext));
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.silent) return;
        notify('error', describe.current(error, mutation.meta?.errorContext));
      },
    }),
  });
}

let browserClient: QueryClient | undefined;
const browserDescribe: { current: Describe } = { current: () => '' };

/** One client per request on the server, one singleton in the browser (TanStack SSR guidance). */
function getQueryClient(describe: Describe) {
  if (isServer) return makeQueryClient({ current: describe });
  browserDescribe.current = describe;
  browserClient ??= makeQueryClient(browserDescribe);
  return browserClient;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const describe = useDescribeError();
  const [client] = useState(() => getQueryClient(describe));
  // The browser client lives across locale switches; it always reads the current translator.
  useEffect(() => {
    browserDescribe.current = describe;
  }, [describe]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
