import type { CategoryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import {
  CheckboxRow,
  FilterFieldset,
  toggle,
} from '@/domains/transactions/components/filters/FilterFieldset';

type CategorySectionProps = {
  categories: Category[];
  selected: string[];
  onChange: (categoryIds: string[]) => void;
};

const GROUPS: { type: CategoryType; label: string }[] = [
  { type: 'EXPENSE', label: 'Despesas' },
  { type: 'INCOME', label: 'Receitas' },
];

// Marcar a categoria já inclui as subcategorias: elas ficam marcadas e travadas
export function CategorySection({ categories, selected, onChange }: CategorySectionProps) {
  const childrenOf = (parentId: string) =>
    categories.filter((category) => category.parentId === parentId);

  function toggleParent(parent: Category, checked: boolean) {
    const childIds = new Set(childrenOf(parent.id).map(({ id }) => id));
    const withoutChildren = selected.filter((id) => !childIds.has(id));
    onChange(toggle(withoutChildren, parent.id, checked));
  }

  return (
    <FilterFieldset section="category" legend="Categoria">
      {categories.length === 0 && <p className="type-note text-muted">Nenhuma categoria.</p>}
      {GROUPS.map((group) => {
        const parents = categories.filter(
          (category) => category.type === group.type && category.parentId === null,
        );
        if (parents.length === 0) return null;

        return (
          <div key={group.type} className="flex flex-col gap-2.5">
            <p className="type-note text-muted">{group.label}</p>
            {parents.map((parent) => {
              const parentChecked = selected.includes(parent.id);
              return (
                <div key={parent.id} className="flex flex-col gap-2.5">
                  <CheckboxRow
                    label={<CategoryName category={parent} />}
                    checked={parentChecked}
                    onChange={(checked) => toggleParent(parent, checked)}
                  />
                  {childrenOf(parent.id).map((child) => (
                    <CheckboxRow
                      key={child.id}
                      className="pl-6"
                      label={<CategoryName category={child} />}
                      checked={parentChecked || selected.includes(child.id)}
                      disabled={parentChecked}
                      onChange={(checked) => onChange(toggle(selected, child.id, checked))}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </FilterFieldset>
  );
}

function CategoryName({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-2 shrink-0"
        style={{ backgroundColor: category.color }}
      />
      {category.name}
    </span>
  );
}
