// Next.js routing only. Composition lives in src/ (Feature-Sliced Design).
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers, ThemeScript } from '@/app';
import '@/app/styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'BusCore', template: '%s · BusCore' },
  description: 'Second Brain for Advanced Computer Electronics',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f8f7' },
    { media: '(prefers-color-scheme: dark)', color: '#071214' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
