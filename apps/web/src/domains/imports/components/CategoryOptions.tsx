import type { EntryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import { categoryOptions } from '@/domains/transactions/utils/category-options';

// As categorias do tipo, cada subcategoria como "Categoria › Subcategoria"; sem "Sem categoria"
export function CategoryOptions({ categories, type }: { categories: Category[]; type: EntryType }) {
  return categoryOptions(categories, type).flatMap(({ category, subcategories }) => [
    <option key={category.id} value={category.id}>
      {category.name}
    </option>,
    ...subcategories.map((child) => (
      <option key={child.id} value={child.id}>
        {category.name} › {child.name}
      </option>
    )),
  ]);
}
