import type { Metadata } from 'next';

import { Topbar } from '@/shared/components/layout/Topbar';

export const metadata: Metadata = {
  title: 'Categorias',
};

export default function CategoriesPage() {
  return <Topbar title="Categorias" />;
}
