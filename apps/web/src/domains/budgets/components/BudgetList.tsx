import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import type { BudgetTableData } from '@/domains/budgets/utils/budget-rows';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';

type BudgetListProps = BudgetTableData & {
  onDefine: (categoryId: string) => void;
};

// Celular: a lista do MobileOrcamentos, só com o valor orçado (o resto é da T20)
export function BudgetList({ rows, total, onDefine }: BudgetListProps) {
  return (
    <section aria-label="Orçamento por categoria" className="flex flex-col px-5 pt-2 pb-5">
      <ul className="flex flex-col">
        {rows.map(({ category, amount }) => (
          <li
            key={category.id}
            className="flex items-center justify-between gap-2 border-b border-surface-active py-3.5"
          >
            <span className="flex items-center gap-2">
              <CategorySwatch color={category.color} className="size-2" />
              {category.name}
            </span>
            {amount === null ? (
              <Button
                className="border-dashed"
                icon={<PlusIcon size={15} strokeWidth={1.8} />}
                onClick={() => onDefine(category.id)}
              >
                Definir orçamento
              </Button>
            ) : (
              <Money cents={amount} className="type-data" />
            )}
          </li>
        ))}
      </ul>
      <p className="flex items-center justify-between py-3.5">
        <span className="type-label">Total orçado</span>
        <Money cents={total} className="type-data font-medium" />
      </p>
    </section>
  );
}
