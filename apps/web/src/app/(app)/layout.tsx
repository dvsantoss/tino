import type { ReactNode } from 'react';

import { SignedInShell } from '@/domains/auth/components/SignedInShell';
import { NewTransactionHost } from '@/domains/transactions/components/NewTransactionHost';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <NewTransactionProvider>
      <SignedInShell>{children}</SignedInShell>
      <NewTransactionHost />
    </NewTransactionProvider>
  );
}
