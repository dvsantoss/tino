import type { TrendMonth } from '@/domains/dashboard/services/dashboard';
import { toPercent, type TrendScale } from '@/domains/dashboard/utils/trend-scale';
import { cn } from '@/shared/utils/cn';

type IncomeExpenseBarsProps = { month: TrendMonth; scale: TrendScale; isDesktop: boolean };

// Receita em tinta e despesa hachurada, lado a lado; valor zero não desenha nada, mas guarda o lugar
export function IncomeExpenseBars({ month, scale, isDesktop }: IncomeExpenseBarsProps) {
  const width = isDesktop ? 'w-[30%] max-w-5.5' : 'w-3.5';
  const height = (value: number) => ({ height: `${toPercent(value, scale)}%` });

  return (
    <>
      <div
        className={cn(width, 'bg-ink', month.income === 0 && 'invisible')}
        style={height(month.income)}
      />
      <div
        className={cn(
          width,
          'border border-b-0 border-hatch bg-paper bg-hatch-lines',
          month.expense === 0 && 'invisible',
        )}
        style={height(month.expense)}
      />
    </>
  );
}
