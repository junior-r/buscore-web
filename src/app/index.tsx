import type { ReactNode } from 'react';
import { AppToaster } from './notifications/AppToaster';
import { QueryProvider } from './query/QueryProvider';
import { SseBridge } from './sse/SseBridge';

export { ThemeScript } from './theme/ThemeScript';

/**
 * App-wide providers (inside NextIntlClientProvider, set by the root layout). The theme is applied
 * by ThemeScript (in <head>); toasts render once here.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <SseBridge />
      {children}
      <AppToaster />
    </QueryProvider>
  );
}
