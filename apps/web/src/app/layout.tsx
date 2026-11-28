import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { QueryProvider } from '@/shared/providers/QueryProvider';
import { fontVariables } from '@/shared/styles/fonts';
import '@/shared/styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'tino', template: '%s · tino' },
  description: 'Gestão financeira pessoal, minimalista e com foco em dashboards.',
};

// Sem "cover", o iPhone não informa a área do gesto ao env(safe-area-inset-bottom)
export const viewport: Viewport = {
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVariables}>
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
