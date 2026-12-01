import type { Metadata } from 'next';

import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Visão geral',
};

export default function OverviewPage() {
  return <Topbar title="Visão geral" mobileBrand />;
}
