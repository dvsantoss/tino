import type { AccountType, IsoDate, MonthKey } from '@repo/shared';

import type { TransactionListItem } from '@/domains/transactions/services/transactions';
import { api } from '@/shared/lib/api';

export type MonthFlow = { month: MonthKey; income: number; expense: number };

export type DashboardOverview = {
  month: MonthKey;
  today: IsoDate;
  // Contas ativas que entraram no saldo; vazio = sem conta ativa
  accountIds: string[];
  filtered: boolean;
  hasTransactions: boolean;
  balance: { start: number; end: number; endDate: IsoDate };
  income: number;
  expense: number;
  // Os 6 meses anteriores ao da tela, do mais antigo ao mais recente
  history: MonthFlow[];
};

export type OverviewFilters = { month: MonthKey; accountIds: string[] };

export async function getDashboardOverview({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardOverview> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardOverview>('/dashboard/overview', {
    params: { month, accounts },
  });
  return data;
}

export type TrendMonth = {
  month: MonthKey;
  income: number;
  expense: number;
  // Saldo no último dia do mês (no mês atual, hoje); null depois de hoje
  balance: number | null;
};

export type TrendCategory = { id: string; name: string; color: string };

export type DashboardTrends = {
  month: MonthKey;
  today: IsoDate;
  // Sempre 12: o mês da tela e os 11 anteriores, do mais antigo ao mais recente
  months: TrendMonth[];
  // Categorias principais de despesa com valor na janela
  categories: TrendCategory[];
  // Despesa de cada categoria principal em cada mês, sem linhas zeradas
  expenses: { month: MonthKey; categoryId: string; amount: number }[];
};

export async function getDashboardTrends({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardTrends> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardTrends>('/dashboard/trends', {
    params: { month, accounts },
  });
  return data;
}

// Despesa do dia, positiva; 0 sem despesa
export type DailyAmount = { date: IsoDate; amount: number };

export type DailyPeak = { date: IsoDate; amount: number; description: string };

export type DashboardDaily = {
  month: MonthKey;
  today: IsoDate;
  // Todos os dias do mês, em ordem, inclusive os depois de hoje
  days: DailyAmount[];
  // Dia até hoje com a maior despesa; null sem despesa até hoje
  peak: DailyPeak | null;
};

export async function getDashboardDaily({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardDaily> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardDaily>('/dashboard/daily', {
    params: { month, accounts },
  });
  return data;
}

// Valor em centavos, sempre positivo
export type FlowItem = { id: string; name: string; color: string; amount: number };

export type DashboardFlow = {
  month: MonthKey;
  // Receitas por categoria principal, do maior para o menor
  income: FlowItem[];
  // Despesas por categoria principal, do maior para o menor
  expenses: FlowItem[];
  // Despesas por subcategoria; a lançada direto na principal fica no item da principal
  subcategoryExpenses: FlowItem[];
};

export async function getDashboardFlow({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardFlow> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardFlow>('/dashboard/flow', {
    params: { month, accounts },
  });
  return data;
}

// Centavos, com sinal: o cartão com fatura fica negativo
export type AccountBalance = { id: string; name: string; type: AccountType; balance: number };

// Saldo de cada conta ativa na data do saldo total, na ordem de criação
export type DashboardAccounts = { month: MonthKey; endDate: IsoDate; accounts: AccountBalance[] };

// As últimas transações do mês até hoje, na ordem do extrato
export type DashboardRecent = { month: MonthKey; today: IsoDate; items: TransactionListItem[] };

export async function getDashboardAccounts({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardAccounts> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardAccounts>('/dashboard/accounts', {
    params: { month, accounts },
  });
  return data;
}

export async function getDashboardRecent({
  month,
  accountIds,
}: OverviewFilters): Promise<DashboardRecent> {
  const accounts = accountIds.length > 0 ? accountIds.join(',') : undefined;
  const { data } = await api.get<DashboardRecent>('/dashboard/recent', {
    params: { month, accounts },
  });
  return data;
}
