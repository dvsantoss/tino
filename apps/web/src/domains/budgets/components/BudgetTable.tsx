import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import type { BudgetTableData } from '@/domains/budgets/utils/budget-rows';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type BudgetTableProps = BudgetTableData & {
  onDefine: (categoryId: string) => void;
};

// Desktop: só as colunas desta feature (Categoria e Orçado); as de acompanhamento são da T20
export function BudgetTable({ rows, total, onDefine }: BudgetTableProps) {
  return (
    <section
      aria-label="Orçamento por categoria"
      className="overflow-x-auto border-b border-line pt-2"
    >
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-left">
            <th scope="col" className="type-label py-3.5 pr-3 pl-8">
              Categoria
            </th>
            <th scope="col" className="type-label px-3 py-3.5 text-right">
              Orçado
            </th>
            <th scope="col" className="w-[30%] py-3.5 pr-8 pl-6">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ category, subtitle, amount }) => (
            <tr
              key={category.id}
              className={cn('border-t border-surface-active', amount === null && 'bg-surface')}
            >
              <td className="py-4 pr-3 pl-8">
                <div className="flex items-center gap-2.5">
                  <CategorySwatch color={category.color} className="size-2.5" />
                  <div className="flex flex-col">
                    <span>{category.name}</span>
                    {(amount === null || subtitle) && (
                      <span className="type-note text-muted">
                        {amount === null ? 'sem orçamento definido' : subtitle}
                      </span>
                    )}
                  </div>
                </div>
              </td>
              <td className="type-data px-3 py-4 text-right">
                {amount === null ? <span className="text-muted">—</span> : <Money cents={amount} />}
              </td>
              <td className="py-4 pr-8 pl-6">
                {amount === null && (
                  <Button
                    className="border-dashed"
                    icon={<PlusIcon size={15} strokeWidth={1.8} />}
                    onClick={() => onDefine(category.id)}
                  >
                    Definir orçamento
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line">
            <th scope="row" className="type-label py-4 pr-3 pl-8 text-left">
              Total orçado
            </th>
            <td className="type-data px-3 py-4 text-right font-medium">
              <Money cents={total} />
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
