import { BudgetProgressBar } from '@/domains/budgets/components/BudgetProgressBar';
import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import { HistoryBars } from '@/domains/budgets/components/HistoryBars';
import type { BudgetLevel, BudgetTableData } from '@/domains/budgets/utils/budget-rows';
import { buildHistoryBars } from '@/domains/budgets/utils/history-bars';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type BudgetTableProps = Pick<BudgetTableData, 'rows'> & {
  todayMarker: number | null;
  onDefine: (categoryId: string) => void;
};

export const LEVEL_TEXT_CLASSES: Record<BudgetLevel, string | undefined> = {
  ok: undefined,
  caution: 'text-caution',
  alert: 'text-alert',
};

export const formatPercent = (percent: number) => `${Math.round(percent * 100)}%`;

const HEADER = 'type-label py-3.5';

export function BudgetTable({ rows, todayMarker, onDefine }: BudgetTableProps) {
  return (
    <section
      aria-label="Orçamento por categoria"
      className="overflow-x-auto border-b border-line pt-2"
    >
      <table className="w-full min-w-225 border-collapse">
        <thead>
          <tr className="text-left">
            <th scope="col" className={cn(HEADER, 'pr-3 pl-8')}>
              Categoria
            </th>
            <th scope="col" className={cn(HEADER, 'px-3 text-right')}>
              Orçado
            </th>
            <th scope="col" className={cn(HEADER, 'px-3 text-right')}>
              Gasto
            </th>
            <th scope="col" className={cn(HEADER, 'px-3 text-right')}>
              Restante
            </th>
            <th scope="col" className={cn(HEADER, 'w-[30%] px-6')}>
              Progresso
            </th>
            <th scope="col" className={cn(HEADER, 'pr-8 pl-3')}>
              6 meses
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { category, subtitle, amount, spent, committed, remaining, percent, level } = row;
            const tone = level ? LEVEL_TEXT_CLASSES[level] : undefined;
            return (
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
                  {amount === null ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <Money cents={amount} />
                  )}
                </td>
                <td className="type-data px-3 py-4 text-right">
                  <div className="flex flex-col items-end">
                    <Money cents={spent} />
                    {committed > 0 && (
                      <span className="type-note text-muted">
                        + <Money cents={committed} /> comprometido
                      </span>
                    )}
                  </div>
                </td>
                <td className={cn('type-data px-3 py-4 text-right', tone)}>
                  {remaining === null ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <Money cents={remaining} />
                  )}
                </td>
                {amount === null || percent === null || level === null ? (
                  <td colSpan={2} className="py-4 pr-8 pl-6">
                    <Button
                      className="border-dashed"
                      icon={<PlusIcon size={15} strokeWidth={1.8} />}
                      onClick={() => onDefine(category.id)}
                    >
                      Definir orçamento
                    </Button>
                  </td>
                ) : (
                  <>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <BudgetProgressBar
                          amount={amount}
                          spent={spent}
                          committed={committed}
                          level={level}
                          todayMarker={todayMarker}
                        />
                        <span className={cn('type-data w-11 text-right', tone)}>
                          {formatPercent(percent)}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 pr-8 pl-3">
                      <HistoryBars bars={buildHistoryBars(row.history, level)} />
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
