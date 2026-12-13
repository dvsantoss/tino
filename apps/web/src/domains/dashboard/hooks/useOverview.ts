import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getDashboardOverview, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

export const DASHBOARD_QUERY_KEY = ['dashboard'] as const;

// Os números anteriores ficam na tela até chegarem os do novo filtro
export function useOverview(filters: OverviewFilters) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'overview', filters.month, filters.accountIds],
    queryFn: () => getDashboardOverview(filters),
    placeholderData: keepPreviousData,
  });
}
