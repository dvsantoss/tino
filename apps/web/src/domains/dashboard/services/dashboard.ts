import type { IsoDate, MonthKey } from '@repo/shared';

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
