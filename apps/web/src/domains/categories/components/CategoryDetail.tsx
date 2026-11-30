import { formatDate, today } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import { Button } from '@/shared/components/Button';
import { Money } from '@/shared/components/Money';

type CategoryDetailProps = {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

export function CategoryDetail({ category, onEdit, onDelete }: CategoryDetailProps) {
  return (
    <section
      aria-label={`Detalhes de ${category.name}`}
      className="flex flex-col gap-7 bg-paper px-5 py-7 md:px-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 flex-none"
              style={{ backgroundColor: category.color }}
            />
            <span className="type-label">
              {category.name} · {formatDate(today(), 'month')}
            </span>
          </span>
          <Money cents={category.monthTotal} className="type-figure text-[40px] md:text-[56px]" />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => onEdit(category)}>Editar</Button>
          <Button onClick={() => onDelete(category)}>Excluir</Button>
        </div>
      </div>
    </section>
  );
}
