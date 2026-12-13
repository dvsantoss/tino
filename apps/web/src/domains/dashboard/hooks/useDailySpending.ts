import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { getDashboardDaily, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

export function useDailySpending(filters: OverviewFilters) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'daily', filters.month, filters.accountIds],
    queryFn: () => getDashboardDaily(filters),
    placeholderData: keepPreviousData,
  });
}
