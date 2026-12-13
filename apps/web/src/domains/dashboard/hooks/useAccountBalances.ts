import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { getDashboardAccounts, type OverviewFilters } from '@/domains/dashboard/services/dashboard';

export function useAccountBalances(filters: OverviewFilters) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'accounts', filters.month, filters.accountIds],
    queryFn: () => getDashboardAccounts(filters),
    placeholderData: keepPreviousData,
  });
}
