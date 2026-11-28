import type { Metadata } from 'next';

import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Contas',
};

export default function AccountsPage() {
  return <Topbar title="Contas" />;
}
