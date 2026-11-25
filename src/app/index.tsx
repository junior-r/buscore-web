import type { ReactNode } from 'react';
import { QueryProvider } from './query/QueryProvider';
import { SseBridge } from './sse/SseBridge';

/** App-wide providers. i18n and theme arrive later, each in its own segment. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <SseBridge />
      {children}
    </QueryProvider>
  );
}
