import type { Metadata } from 'next';

import { NotFoundScreen } from '@/shared/components/NotFoundScreen';

export const metadata: Metadata = {
  title: 'Página não encontrada',
};

export default function NotFound() {
  return <NotFoundScreen />;
}
