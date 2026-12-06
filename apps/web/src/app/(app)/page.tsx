import type { Metadata } from 'next';

import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Visão geral',
};

export default function OverviewPage() {
  return <Topbar title="Visão geral" mobileBrand actions={<NewTransactionButton />} />;
}
