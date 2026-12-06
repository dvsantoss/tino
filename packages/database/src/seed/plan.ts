import type { AccountKey } from './fixtures.js';

// Um lançamento planejado, antes de virar linha no banco (valor sempre positivo aqui)
export type PlannedExpense = {
  day: number;
  category: string;
  description: string;
  account: AccountKey;
  amount: number;
  note?: string;
};

export type PlannedIncome = {
  day: number;
  category: string;
  description: string;
  account: AccountKey;
  amount: number;
  note?: string;
};

export type PlannedTransfer = {
  day: number;
  from: AccountKey;
  to: AccountKey;
  amount: number;
  description: string;
  note?: string;
};

export type PlannedMonth = {
  year: number;
  month: number;
  expenses: PlannedExpense[];
  incomes: PlannedIncome[];
  transfers: PlannedTransfer[];
};

export function sumBy<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((total, item) => total + pick(item), 0);
}
