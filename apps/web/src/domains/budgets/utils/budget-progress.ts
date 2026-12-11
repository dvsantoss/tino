import {
  daysInMonth,
  monthEnd,
  monthKeyToDate,
  parseIsoDate,
  toMonthKey,
  type IsoDate,
  type MonthKey,
} from '@repo/shared';

import type { BudgetProgress } from '@/domains/budgets/services/budgets';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';

// Mês da tela em relação ao "hoje" da API
export type ProgressPhase = 'past' | 'current' | 'future';

export type ProgressSummary = {
  phase: ProgressPhase;
  month: MonthKey;
  today: IsoDate;
  lastDay: IsoDate;
  daysInMonth: number;
  // Algum orçamento no mês; sem ele, a tela convida a definir
  hasBudget: boolean;
  // Totais só das categorias orçadas
  budgeted: number;
  spent: number;
  committed: number;
  free: number;
  daysLeft: number;
  dailyAllowance: number | null;
  idealToDate: number | null;
  // Gasto − ideal até hoje: positivo é acima do ritmo
  paceDiff: number | null;
  // Fração do mês até hoje (0 a 1), para o marcador de hoje
  todayMarker: number | null;
};

export function progressPhase(month: MonthKey, day: IsoDate): ProgressPhase {
  const current = toMonthKey(day);
  if (month === current) return 'current';
  return month < current ? 'past' : 'future';
}

export function buildProgressSummary(
  rows: BudgetRow[],
  progress: Pick<BudgetProgress, 'month' | 'today'>,
): ProgressSummary {
  const { month, today } = progress;
  const phase = progressPhase(month, today);
  const { year, month: monthNumber } = parseIsoDate(monthKeyToDate(month));
  const days = daysInMonth(year, monthNumber);
  const dayOfMonth = parseIsoDate(today).day;

  const budgetedRows = rows.filter((row) => row.amount !== null);
  const sum = (pick: (row: BudgetRow) => number) =>
    budgetedRows.reduce((total, row) => total + pick(row), 0);
  const budgeted = sum((row) => row.amount ?? 0);
  const spent = sum((row) => row.spent);
  const committed = sum((row) => row.committed);
  const free = budgeted - spent - committed;

  // Hoje ainda conta: o livre pode ser usado hoje
  const daysLeft = phase === 'current' ? days - dayOfMonth + 1 : phase === 'future' ? days : 0;
  const dailyAllowance = free > 0 && daysLeft > 0 ? Math.floor(free / daysLeft) : null;
  const idealToDate = phase === 'current' ? Math.round((budgeted * dayOfMonth) / days) : null;

  return {
    phase,
    month,
    today,
    lastDay: monthEnd(monthKeyToDate(month)),
    daysInMonth: days,
    hasBudget: budgetedRows.length > 0,
    budgeted,
    spent,
    committed,
    free,
    daysLeft,
    dailyAllowance,
    idealToDate,
    paceDiff: idealToDate === null ? null : spent - idealToDate,
    todayMarker: phase === 'current' ? dayOfMonth / days : null,
  };
}
