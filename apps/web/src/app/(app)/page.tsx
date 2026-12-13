import type { Metadata } from 'next';
import { Suspense } from 'react';

import { OverviewScreen } from '@/domains/dashboard/components/OverviewScreen';
import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Visão geral',
};

// Período e contas vêm da URL (useSearchParams): sem o Suspense, o next build falha
export default function OverviewPage() {
  return (
    <Suspense
      fallback={
        <>
          <Topbar title="Visão geral" mobileBrand />
          <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
            Carregando visão geral…
          </p>
        </>
      }
    >
      <OverviewScreen />
    </Suspense>
  );
}
