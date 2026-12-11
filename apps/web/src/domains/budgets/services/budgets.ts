import { BUDGET_COPY_MONTHS, type IsoDate, type MonthKey } from '@repo/shared';

import { api } from '@/shared/lib/api';

// Centavos, sempre positivos; categoria ausente da lista = sem orçamento no mês
export type BudgetItem = { categoryId: string; amount: number };

export type MonthBudgets = { month: MonthKey; budgets: BudgetItem[] };

export type MonthSummary = { month: MonthKey; total: number; categoryCount: number };

export type CopyBudgetsPayload = { from: MonthKey; to: MonthKey[]; replace: boolean };

// before: como os meses copiados estavam, para o "Desfazer"
export type CopyBudgetsResult = { copied: MonthKey[]; before: MonthBudgets[] };

// Histórico de 6 meses: só gasto (até hoje); budget null = sem orçamento naquele mês
export type MonthHistory = { month: MonthKey; spent: number; budget: number | null };

// Gasto: despesas até hoje; comprometido: despesas depois de hoje, no mês. Subcategorias somadas
export type CategoryProgress = {
  categoryId: string;
  spent: number;
  committed: number;
  history: MonthHistory[];
};

export type Commitment = {
  id: string;
  date: IsoDate;
  description: string;
  amount: number;
  categoryId: string;
};

// Agregados do mês; `today` é o "hoje" da API, usado em todo cálculo da tela
export type BudgetProgress = {
  month: MonthKey;
  today: IsoDate;
  categories: CategoryProgress[];
  daily: { date: IsoDate; amount: number }[];
  commitments: Commitment[];
  nextMonthCommitted: number;
};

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

export async function getBudgetProgress(month: MonthKey): Promise<BudgetProgress> {
  const { data } = await api.get<BudgetProgress>('/budgets/progress', { params: { month } });
  return data;
}
