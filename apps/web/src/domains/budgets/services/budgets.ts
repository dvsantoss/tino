import { BUDGET_COPY_MONTHS, type MonthKey } from '@repo/shared';

import { api } from '@/shared/lib/api';

// Centavos, sempre positivos; categoria ausente da lista = sem orçamento no mês
export type BudgetItem = { categoryId: string; amount: number };

export type MonthBudgets = { month: MonthKey; budgets: BudgetItem[] };

export type MonthSummary = { month: MonthKey; total: number; categoryCount: number };

export type CopyBudgetsPayload = { from: MonthKey; to: MonthKey[]; replace: boolean };

// before: como os meses copiados estavam, para o "Desfazer"
export type CopyBudgetsResult = { copied: MonthKey[]; before: MonthBudgets[] };

export async function getBudgets(month: MonthKey): Promise<MonthBudgets> {
  const { data } = await api.get<MonthBudgets>('/budgets', { params: { month } });
  return data;
}

export async function getBudgetMonths(from: MonthKey): Promise<MonthSummary[]> {
  const { data } = await api.get<MonthSummary[]>('/budgets/months', {
    params: { from, count: BUDGET_COPY_MONTHS },
  });
  return data;
}

// Substitui cada mês enviado por inteiro
export async function saveBudgets(months: MonthBudgets[]): Promise<MonthBudgets[]> {
  const { data } = await api.put<{ months: MonthBudgets[] }>('/budgets', { months });
  return data.months;
}

export async function copyBudgets(payload: CopyBudgetsPayload): Promise<CopyBudgetsResult> {
  const { data } = await api.post<CopyBudgetsResult>('/budgets/copy', payload);
  return data;
}
