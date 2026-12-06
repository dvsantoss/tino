import type { ReactNode } from 'react';

import { NewTransactionHost } from '@/domains/transactions/components/NewTransactionHost';
import { AppShell } from '@/shared/components/layout/AppShell';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <NewTransactionProvider>
      <AppShell>{children}</AppShell>
      <NewTransactionHost />
    </NewTransactionProvider>
  );
}
