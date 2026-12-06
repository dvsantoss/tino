import type { IsoDate } from '@repo/shared';

import type {
  TransactionListItem,
  TransactionsSummary,
} from '@/domains/transactions/services/transactions';

export type StatementDay = {
  date: IsoDate;
  // Do período inteiro, vindo do resumo: não depende de quantas linhas já carregaram
  total: number | null;
  items: TransactionListItem[];
};

// As linhas já vêm na ordem do extrato; um dia cortado entre duas páginas vira um só
export function groupStatementDays(
  items: TransactionListItem[],
  days: TransactionsSummary['days'],
): StatementDay[] {
  const totals = new Map(days.map((day) => [day.date, day.total]));
  const groups = new Map<IsoDate, StatementDay>();

  for (const item of items) {
    const group = groups.get(item.date);
    if (group) group.items.push(item);
    else
      groups.set(item.date, {
        date: item.date,
        total: totals.get(item.date) ?? null,
        items: [item],
      });
  }

  return [...groups.values()];
}
