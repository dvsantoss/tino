import { formatDate, today, type CategoryType } from '@repo/shared';

import {
  CATEGORY_COLUMNS,
  CategoryRow,
  SubcategoryRow,
} from '@/domains/categories/components/CategoryRow';
import type { Category } from '@/domains/categories/services/categories';
import type { CategoryNode } from '@/domains/categories/utils/category-tree';
import { Button } from '@/shared/components/Button';
import { getTabId, Tabs } from '@/shared/components/Tabs';
import { cn } from '@/shared/utils/cn';

export const CATEGORY_TABS_PREFIX = 'categories-type';

export const TYPE_LABELS: Record<CategoryType, { plural: string; empty: string }> = {
  EXPENSE: { plural: 'Despesas', empty: 'Nenhuma categoria de despesa' },
  INCOME: { plural: 'Receitas', empty: 'Nenhuma categoria de receita' },
};

type CategoryListProps = {
  type: CategoryType;
  counts: Record<CategoryType, number>;
  tree: CategoryNode[];
  selectedId: string | null;
  expandedId: string | null;
  onTypeChange: (type: CategoryType) => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onCreateSubcategory: (parent: Category) => void;
};

export function CategoryList({
  type,
  counts,
  tree,
  selectedId,
  expandedId,
  onTypeChange,
  onSelect,
  onCreate,
  onCreateSubcategory,
}: CategoryListProps) {
  const items = (Object.keys(TYPE_LABELS) as CategoryType[]).map((id) => ({
    id,
    label: `${TYPE_LABELS[id].plural} · ${counts[id]}`,
  }));

  return (
    <section aria-label="Lista de categorias" className="flex flex-col bg-paper">
      <Tabs
        idPrefix={CATEGORY_TABS_PREFIX}
        label="Tipo de categoria"
        items={items}
        value={type}
        onChange={(id) => onTypeChange(id as CategoryType)}
      />

      <div role="tabpanel" aria-labelledby={getTabId(CATEGORY_TABS_PREFIX, type)}>
        {tree.length === 0 ? (
          <div className="flex flex-col items-start gap-4 px-5 py-10 md:px-8">
            <p className="type-body text-prose">{TYPE_LABELS[type].empty}</p>
            <Button variant="primary" onClick={onCreate}>
              Nova categoria
            </Button>
          </div>
        ) : (
          <>
            <div
              className={cn('grid gap-3 border-b border-line px-5 py-3 md:px-8', CATEGORY_COLUMNS)}
            >
              <span className="type-label">Categoria</span>
              <span className="type-label text-right">Lanç.</span>
              <span className="type-label text-right">{formatDate(today(), 'month')}</span>
            </div>
            <ul>
              {tree.map(({ category, subcategories }) => {
                const expanded = category.id === expandedId;
                return (
                  <li
                    key={category.id}
                    className={cn('border-b border-surface-active', expanded && 'bg-surface')}
                  >
                    <CategoryRow
                      category={category}
                      selected={category.id === selectedId}
                      onSelect={onSelect}
                    />
                    {expanded && (
                      <div className="flex flex-col pr-5 pb-3 pl-13 md:pr-8">
                        {subcategories.map((child) => (
                          <SubcategoryRow
                            key={child.id}
                            category={child}
                            selected={child.id === selectedId}
                            onSelect={onSelect}
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => onCreateSubcategory(category)}
                          className="focus-ring mt-1 h-7.5 self-start border border-dashed border-mist px-2.5 text-[13px] text-muted"
                        >
                          + subcategoria
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
