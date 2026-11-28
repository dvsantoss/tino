import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { DesignShowcase } from '@/domains/design/components/DesignShowcase';

export const metadata: Metadata = {
  title: 'Design · tino',
};

export default function DesignPage() {
  // A vitrine é só de desenvolvimento: no build de produção a rota não existe
  if (process.env.NODE_ENV === 'production') notFound();

  return <DesignShowcase />;
}
