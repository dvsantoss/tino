import { formatDate, monthKeyToDate, type MonthKey } from '@repo/shared';

import type { ProgressPhase } from '@/domains/budgets/utils/budget-progress';
import type { DashboardOverview } from '@/domains/dashboard/services/dashboard';

export type Direction = 'up' | 'down' | 'flat';

export type BalanceVariation = {
  direction: Direction;
  // Sem sinal: a seta diz a direção
  amount: number;
  // Sobre o saldo do início; nulo quando ele é zero ou negativo
  percent: number | null;
  suffix: string;
};

export function variationSuffix(month: MonthKey, phase: ProgressPhase): string {
  const start = monthKeyToDate(month);
  return phase === 'current'
    ? `desde ${formatDate(start, 'longDay')}`
    : `em ${formatDate(start, 'month')}`;
}

// Mês futuro não tem variação: o saldo mostrado é o de hoje
export function balanceVariation(
  { month, balance }: Pick<DashboardOverview, 'month' | 'balance'>,
  phase: ProgressPhase,
): BalanceVariation | null {
  if (phase === 'future') return null;

  const difference = balance.end - balance.start;
  const direction: Direction = difference > 0 ? 'up' : difference < 0 ? 'down' : 'flat';
  return {
    direction,
    amount: Math.abs(difference),
    percent: balance.start > 0 ? difference / balance.start : null,
    suffix: variationSuffix(month, phase),
  };
}
