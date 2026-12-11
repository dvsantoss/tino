import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BudgetsScreen } from '@/domains/budgets/components/BudgetsScreen';
import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Orçamentos',
};

// O mês vem da URL (useSearchParams): sem o Suspense, o next build falha
export default function BudgetsPage() {
  return (
    <Suspense
      fallback={
        <>
          <Topbar title="Orçamentos" />
          <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
            Carregando orçamentos…
          </p>
        </>
      }
    >
      <BudgetsScreen />
    </Suspense>
  );
}
