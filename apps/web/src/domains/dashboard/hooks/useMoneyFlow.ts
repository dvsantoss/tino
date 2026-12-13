import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { getDashboardFlow, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

// Só o desktop mostra o Sankey: no celular a rota nem é chamada
export function useMoneyFlow(filters: OverviewFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'flow', filters.month, filters.accountIds],
    queryFn: () => getDashboardFlow(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}
