import type { ReactNode } from 'react';
import { MotionProvider } from '@/shared/ui';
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
      <MotionProvider>
        <SseBridge />
        {children}
        <AppToaster />
      </MotionProvider>
    </QueryProvider>
  );
}
