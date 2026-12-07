import type { Metadata } from 'next';
import { Suspense } from 'react';

import { TransactionsScreen } from '@/domains/transactions/components/TransactionsScreen';
import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Transações',
};

// Os filtros vêm da URL (useSearchParams): sem o Suspense, o next build falha
export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <>
          <Topbar title="Transações" />
          <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
            Carregando transações…
          </p>
        </>
      }
    >
      <TransactionsScreen />
    </Suspense>
  );
}
