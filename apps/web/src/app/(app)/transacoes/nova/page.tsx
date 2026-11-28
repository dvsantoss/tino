import type { Metadata } from 'next';

import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Nova transação',
};

export default function NewTransactionPage() {
  return <Topbar title="Nova transação" />;
}
