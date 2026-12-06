import type { Metadata } from 'next';

import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Orçamentos',
};

export default function BudgetsPage() {
  return <Topbar title="Orçamentos" />;
}
