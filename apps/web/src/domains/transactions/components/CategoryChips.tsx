import type { Category } from '@/domains/categories/services/categories';
import { cn } from '@/shared/utils/cn';

type CategoryChipsProps = {
  label: string;
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// Chips do artboard: bolinha com a cor gravada e o nome; o marcado fica em Tinta
export function CategoryChips({ label, categories, selectedId, onSelect }: CategoryChipsProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {categories.map((category) => {
        const selected = category.id === selectedId;
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(category.id)}
            className={cn(
              'focus-ring inline-flex h-9 items-center gap-2 border px-3',
              selected ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink',
            )}
          >
            <span
              aria-hidden="true"
              className="size-2 shrink-0"
              style={{ backgroundColor: category.color }}
            />
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
