import type { Metadata } from 'next';

import { TransactionsScreen } from '@/domains/transactions/components/TransactionsScreen';

export const metadata: Metadata = {
  title: 'Transações',
};

export default function TransactionsPage() {
  return <TransactionsScreen />;
}
