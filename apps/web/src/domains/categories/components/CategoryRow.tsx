import type { Category } from '@/domains/categories/services/categories';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

export const CATEGORY_COLUMNS = 'grid-cols-[minmax(0,1fr)_70px_110px]';

type CategoryRowProps = {
  category: Category;
  selected: boolean;
  onSelect: (id: string) => void;
};

export function CategoryRow({ category, selected, onSelect }: CategoryRowProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(category.id)}
      className={cn(
        'focus-ring grid w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-surface md:px-8',
        CATEGORY_COLUMNS,
        selected && 'font-medium',
      )}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-2.5 flex-none"
          style={{ backgroundColor: category.color }}
        />
        <span className="truncate">{category.name}</span>
      </span>
      <span className="type-data text-right text-muted">{category.monthCount}</span>
      <Money cents={category.monthTotal} className="type-data text-right" />
    </button>
  );
}

type SubcategoryRowProps = {
  category: Category;
  selected: boolean;
  onSelect: (id: string) => void;
};

export function SubcategoryRow({ category, selected, onSelect }: SubcategoryRowProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(category.id)}
      className={cn(
        'focus-ring grid w-full gap-3 py-1.5 text-left text-prose hover:text-ink',
        CATEGORY_COLUMNS,
        selected && 'font-medium text-ink',
      )}
    >
      <span className="truncate">{category.name}</span>
      <span className="type-data text-right text-muted">{category.monthCount}</span>
      <Money cents={category.monthTotal} className="type-data text-right" />
    </button>
  );
}
