import type { Metadata } from 'next';

import { CategoriesScreen } from '@/domains/categories/components/CategoriesScreen';

export const metadata: Metadata = {
  title: 'Categorias',
};

export default function CategoriesPage() {
  return <CategoriesScreen />;
}
