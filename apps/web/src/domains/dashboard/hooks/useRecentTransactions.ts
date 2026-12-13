import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { getDashboardRecent, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

export function useRecentTransactions(filters: OverviewFilters) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'recent', filters.month, filters.accountIds],
    queryFn: () => getDashboardRecent(filters),
    placeholderData: keepPreviousData,
  });
}
