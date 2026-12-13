import { monthKeyToDate, monthPeriod, type MonthKey, type Period } from '@repo/shared';

import {
  defaultFilters,
  serializeStatementFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';

const STATEMENT_PATH = '/transacoes';

type StatementScope = { month: MonthKey; accountIds: string[] };

function statementHref(
  { month, accountIds }: StatementScope,
  currentMonth: Period,
  patch: Partial<StatementFilters>,
): string {
  const filters: StatementFilters = {
    ...defaultFilters(currentMonth),
    period: monthPeriod(monthKeyToDate(month)),
    accountIds,
    ...patch,
  };
  const query = serializeStatementFilters(filters, currentMonth);
  return query ? `${STATEMENT_PATH}?${query}` : STATEMENT_PATH;
}

// Extrato do mês e das contas da visão geral, só com a categoria (e as subcategorias dela)
export function categoryStatementHref(
  scope: StatementScope & { categoryId: string },
  currentMonth: Period,
): string {
  return statementHref(scope, currentMonth, { categoryIds: [scope.categoryId] });
}

// "Ver tudo": o mesmo recorte, só com despesas
export function expensesStatementHref(scope: StatementScope, currentMonth: Period): string {
  return statementHref(scope, currentMonth, { types: ['EXPENSE'] });
}
