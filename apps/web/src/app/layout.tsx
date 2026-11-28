import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { fontVariables } from '@/shared/styles/fonts';
import '@/shared/styles/globals.css';

export const metadata: Metadata = {
  title: 'tino',
  description: 'Gestão financeira pessoal, minimalista e com foco em dashboards.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
