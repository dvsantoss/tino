import type { Metadata } from 'next';

import { AccountsScreen } from '@/domains/accounts/components/AccountsScreen';

export const metadata: Metadata = {
  title: 'Contas',
};

export default function AccountsPage() {
  return <AccountsScreen />;
}
