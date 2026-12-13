import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { getDashboardTrends, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

// Os três tipos de gráfico saem da mesma resposta: trocar o tipo não busca de novo
export function useTrends(filters: OverviewFilters) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'trends', filters.month, filters.accountIds],
    queryFn: () => getDashboardTrends(filters),
    placeholderData: keepPreviousData,
  });
}
