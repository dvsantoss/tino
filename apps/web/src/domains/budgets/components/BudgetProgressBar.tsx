import type { BudgetLevel } from '@/domains/budgets/utils/budget-rows';
import { cn } from '@/shared/utils/cn';

type BudgetProgressBarProps = {
  amount: number;
  spent: number;
  committed: number;
  level: BudgetLevel;
  // Fração do mês até hoje; null fora do mês atual
  todayMarker: number | null;
  size?: 'md' | 'sm';
};

const percentOf = (value: number) => `${Math.min(Math.max(value, 0), 1) * 100}%`;

// Gasto, depois o comprometido hachurado até no máximo o fim da barra, e o marcador de hoje
export function BudgetProgressBar({
  amount,
  spent,
  committed,
  level,
  todayMarker,
  size = 'md',
}: BudgetProgressBarProps) {
  const spentRatio = Math.min(spent / amount, 1);
  const committedRatio = Math.min(committed / amount, 1 - spentRatio);

  return (
    <div
      aria-hidden="true"
      data-testid="budget-progress-bar"
      className={cn('relative flex flex-1 bg-surface-active', size === 'md' ? 'h-2' : 'h-1.5')}
    >
      <div
        data-testid="bar-spent"
        style={{ width: percentOf(spentRatio) }}
        className={cn(
          'h-full origin-left animate-grow-x motion-reduce:animate-none',
          level === 'alert' ? 'bg-alert' : 'bg-ink',
        )}
      />
      {committedRatio > 0 && (
        <div
          data-testid="bar-committed"
          // Cresce depois do gasto, como se continuasse a mesma barra
          style={{ width: percentOf(committedRatio), animationDelay: '300ms' }}
          className="bg-hatch-stripes h-full origin-left animate-grow-x motion-reduce:animate-none"
        />
      )}
      {todayMarker !== null && (
        <div
          data-testid="bar-today"
          style={{ left: percentOf(todayMarker) }}
          className={cn(
            'absolute border-l border-ink',
            size === 'md' ? '-top-1 -bottom-1' : '-top-0.75 -bottom-0.75',
          )}
        />
      )}
    </div>
  );
}
