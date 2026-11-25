import type { ReactNode } from 'react';
import { QueryProvider } from './query/QueryProvider';
import { SseBridge } from './sse/SseBridge';

export { ThemeScript } from './theme/ThemeScript';

/** App-wide providers. The theme is applied by ThemeScript (in <head>) and shared/lib `useTheme`. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <SseBridge />
      {children}
    </QueryProvider>
  );
}
