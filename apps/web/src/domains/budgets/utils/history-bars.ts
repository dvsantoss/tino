import type { MonthHistory } from '@/domains/budgets/services/budgets';
import type { BudgetLevel } from '@/domains/budgets/utils/budget-rows';

// current: o mês da tela; over: mês anterior acima do orçamento daquele mês
export type HistoryBarTone = 'current' | 'current-alert' | 'over' | 'base';

export type HistoryBar = {
  month: string;
  height: string;
  tone: HistoryBarTone;
  spent: number;
  budget: number | null;
};

// Altura relativa ao maior entre os gastos e os orçamentos dos 6 meses
export function buildHistoryBars(history: MonthHistory[], level: BudgetLevel | null): HistoryBar[] {
  const max = Math.max(...history.flatMap(({ spent, budget }) => [spent, budget ?? 0]), 0);

  return history.map(({ month, spent, budget }, index) => {
    const isCurrent = index === history.length - 1;
    let tone: HistoryBarTone = 'base';
    if (isCurrent) tone = level === 'alert' ? 'current-alert' : 'current';
    else if (budget !== null && spent > budget) tone = 'over';
    return { month, height: max > 0 ? `${(spent / max) * 100}%` : '0%', tone, spent, budget };
  });
}
