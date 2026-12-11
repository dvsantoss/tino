import { formatBRL } from '@repo/shared';

import { BudgetProgressBar } from '@/domains/budgets/components/BudgetProgressBar';
import { formatPercent, LEVEL_TEXT_CLASSES } from '@/domains/budgets/components/BudgetTable';
import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import type { BudgetRow, BudgetTableData } from '@/domains/budgets/utils/budget-rows';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

type BudgetListProps = Pick<BudgetTableData, 'rows'> & {
  todayMarker: number | null;
  onDefine: (categoryId: string) => void;
};

const committedText = (committed: number) =>
  committed > 0 ? ` · + ${formatBRL(committed)} comprometido` : '';

function detailOf({ amount, spent, committed, percent }: BudgetRow): string {
  if (amount === null || percent === null) {
    const spentText = spent > 0 ? `${formatBRL(spent)} gasto` : '';
    return `${spentText}${committedText(committed)}`.replace(/^ · /, '');
  }
  return `${formatBRL(spent)} de ${formatBRL(amount)} · ${formatPercent(percent)}${committedText(committed)}`;
}

// Celular: a lista do MobileOrcamentos, com o restante, a barra e o detalhe
export function BudgetList({ rows, todayMarker, onDefine }: BudgetListProps) {
  return (
    <section aria-label="Orçamento por categoria" className="flex flex-col px-5 pt-2 pb-5">
      <ul className="flex flex-col">
        {rows.map((row) => {
          const { category, amount, spent, committed, remaining, level } = row;
          const detail = detailOf(row);
          return (
            <li
              key={category.id}
              className="flex flex-col gap-2 border-b border-surface-active py-3.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-2">
                  <CategorySwatch color={category.color} className="size-2" />
                  {category.name}
                </span>
                {remaining !== null && level !== null && (
                  <span className={cn('type-data', LEVEL_TEXT_CLASSES[level])}>
                    {remaining < 0 ? 'passou' : 'restam'} {formatBRL(Math.abs(remaining))}
                  </span>
                )}
              </div>
              {amount !== null && level !== null && (
                <BudgetProgressBar
                  amount={amount}
                  spent={spent}
                  committed={committed}
                  level={level}
                  todayMarker={todayMarker}
                  size="sm"
                />
              )}
              {detail && <span className="type-note text-muted">{detail}</span>}
              {amount === null && (
                <Button
                  className="self-start border-dashed"
                  icon={<PlusIcon size={15} strokeWidth={1.8} />}
                  onClick={() => onDefine(category.id)}
                >
                  Definir orçamento
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
