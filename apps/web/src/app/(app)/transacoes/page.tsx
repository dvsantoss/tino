import type { Metadata } from 'next';

import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Transações',
};

export default function TransactionsPage() {
  return <Topbar title="Transações" actions={<NewTransactionButton />} />;
}
