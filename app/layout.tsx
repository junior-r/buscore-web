// Next.js routing only. Composition lives in src/ (Feature-Sliced Design).
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/app';
import '@/app/styles/globals.css';

export const metadata: Metadata = {
  title: 'BusCore',
  description: 'Second Brain for Advanced Computer Electronics',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
