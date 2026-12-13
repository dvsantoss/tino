import {
  monthKeyToDate,
  monthPeriod,
  type IsoDate,
  type MonthKey,
  type Period,
} from '@repo/shared';

import type { FlowNode } from '@/domains/dashboard/utils/money-flow';
import {
  defaultFilters,
  serializeStatementFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';

const STATEMENT_PATH = '/transacoes';

type StatementScope = { month: MonthKey; accountIds: string[] };

function statementHref(
  { period, accountIds }: { period: Period; accountIds: string[] },
  currentMonth: Period,
  patch: Partial<StatementFilters>,
): string {
  const filters: StatementFilters = {
    ...defaultFilters(currentMonth),
    period,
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
  return statementHref(monthScope(scope), currentMonth, { categoryIds: [scope.categoryId] });
}

// "Ver tudo": o mesmo recorte, só com despesas
export function expensesStatementHref(scope: StatementScope, currentMonth: Period): string {
  return statementHref(monthScope(scope), currentMonth, { types: ['EXPENSE'] });
}

// Extrato de um dia só, com as despesas das contas da visão geral
export function dayStatementHref(
  { date, accountIds }: { date: IsoDate; accountIds: string[] },
  currentMonth: Period,
): string {
  return statementHref({ period: { start: date, end: date }, accountIds }, currentMonth, {
    types: ['EXPENSE'],
  });
}

// Sankey: categoria ou grupo filtra pelas categorias; "Entradas", só receitas;
// "Sobrou" e "Do saldo", receitas e despesas (a conta que dá o valor)
export function flowStatementHref(
  scope: StatementScope,
  node: Pick<FlowNode, 'kind' | 'categoryIds'> | null,
  currentMonth: Period,
): string {
  const patch: Partial<StatementFilters> = !node
    ? { types: ['INCOME'] }
    : node.kind === 'leftover' || node.kind === 'from-balance'
      ? { types: ['EXPENSE', 'INCOME'] }
      : { categoryIds: node.categoryIds };
  return statementHref(monthScope(scope), currentMonth, patch);
}

function monthScope({ month, accountIds }: StatementScope) {
  return { period: monthPeriod(monthKeyToDate(month)), accountIds };
}
