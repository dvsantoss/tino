'use client';

import type { MonthKey } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { useAccounts } from '@/domains/accounts/hooks/useAccounts';
import { useBudgetProgress } from '@/domains/budgets/hooks/useBudgetProgress';
import { useBudgets } from '@/domains/budgets/hooks/useBudgets';
import {
  buildProgressSummary,
  progressPhase,
  type ProgressSummary,
} from '@/domains/budgets/utils/budget-progress';
import { buildBudgetRows } from '@/domains/budgets/utils/budget-rows';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import { AccountBalances } from '@/domains/dashboard/components/AccountBalances';
import { AccountFilterButton } from '@/domains/dashboard/components/AccountFilterButton';
import { AccountFilterDialog } from '@/domains/dashboard/components/AccountFilterDialog';
import { CategorySpending } from '@/domains/dashboard/components/CategorySpending';
import { MoneyFlow } from '@/domains/dashboard/components/MoneyFlow';
import { OverviewEmptyState } from '@/domains/dashboard/components/OverviewEmptyState';
import { OverviewHero } from '@/domains/dashboard/components/OverviewHero';
import { OverviewStats } from '@/domains/dashboard/components/OverviewStats';
import { OverviewWidgets } from '@/domains/dashboard/components/OverviewWidgets';
import { PeriodButton } from '@/domains/dashboard/components/PeriodButton';
import { PeriodDialog } from '@/domains/dashboard/components/PeriodDialog';
import { RecentTransactions } from '@/domains/dashboard/components/RecentTransactions';
import { SpendingCalendar } from '@/domains/dashboard/components/SpendingCalendar';
import { useAccountBalances } from '@/domains/dashboard/hooks/useAccountBalances';
import { useDailySpending } from '@/domains/dashboard/hooks/useDailySpending';
import { useMoneyFlow } from '@/domains/dashboard/hooks/useMoneyFlow';
import { useOverview } from '@/domains/dashboard/hooks/useOverview';
import { useOverviewFilters } from '@/domains/dashboard/hooks/useOverviewFilters';
import { useRecentTransactions } from '@/domains/dashboard/hooks/useRecentTransactions';
import { useTrends } from '@/domains/dashboard/hooks/useTrends';
import type {
  DashboardAccounts,
  DashboardDaily,
  DashboardFlow,
  DashboardOverview,
  DashboardRecent,
  DashboardTrends,
} from '@/domains/dashboard/services/dashboard';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { accountFilterLabel } from '@/domains/dashboard/utils/overview-labels';
import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import { activeAccountsInOrder } from '@/domains/transactions/utils/default-account';
import { Button } from '@/shared/components/Button';
import { Topbar } from '@/shared/components/layout/Topbar';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

type OpenDialog = 'period' | 'accounts' | null;

export function OverviewScreen() {
  const { filters, chart, currentMonth, setFilters, setChart } = useOverviewFilters();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const overview = useOverview(filters);
  const accounts = useAccounts();
  // O livre para gastar é o mesmo da tela Orçamentos: mesmas consultas e mesmas funções
  const categories = useCategories();
  const budgets = useBudgets(filters.month);
  const progress = useBudgetProgress(filters.month);
  const queries = [overview, accounts, categories, budgets, progress];
  // Em paralelo, mas fora da espera da tela: o gráfico tem carregando e erro próprios
  const trends = useTrends(filters);
  const daily = useDailySpending(filters);
  const flow = useMoneyFlow(filters, isDesktop);
  const balances = useAccountBalances(filters);
  const recent = useRecentTransactions(filters);

  const summary =
    categories.isSuccess && budgets.isSuccess && progress.isSuccess
      ? buildProgressSummary(
          buildBudgetRows(categories.data, budgets.data.budgets, progress.data).rows,
          progress.data,
        )
      : null;
  const activeAccounts = accounts.data ? activeAccountsInOrder(accounts.data) : [];
  const filterLabel = accountFilterLabel(
    overview.data?.accountIds ?? filters.accountIds,
    activeAccounts,
    overview.data?.filtered ?? filters.accountIds.length > 0,
  );
  const selectedAccounts = overview.data?.filtered ? overview.data.accountIds : [];

  const openPeriod = () => setDialog('period');
  const openAccounts = () => setDialog('accounts');
  const actions = (
    <>
      <PeriodButton month={filters.month} isDesktop={isDesktop} onOpen={openPeriod} />
      {isDesktop && <AccountFilterButton label={filterLabel} isDesktop onOpen={openAccounts} />}
      <NewTransactionButton />
    </>
  );

  return (
    <>
      <Topbar title="Visão geral" mobileBrand actions={actions} />

      {!isDesktop && (
        <div className="border-b border-line px-5 py-3">
          <AccountFilterButton label={filterLabel} isDesktop={false} onOpen={openAccounts} />
        </div>
      )}

      {queries.some((query) => query.isPending) && (
        <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
          Carregando visão geral…
        </p>
      )}

      {queries.some((query) => query.isError) && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Não foi possível carregar a visão geral.</p>
          <Button onClick={() => queries.forEach((query) => void query.refetch())}>
            Tentar de novo
          </Button>
        </div>
      )}

      {queries.every((query) => query.isSuccess) && overview.data && summary && (
        <OverviewContent
          overview={overview.data}
          summary={summary}
          trends={trends}
          daily={daily}
          flow={flow}
          balances={balances}
          recent={recent}
          chart={chart}
          onChartChange={setChart}
          currentMonth={currentMonth}
          isDesktop={isDesktop}
        />
      )}

      <PeriodDialog
        open={dialog === 'period'}
        month={filters.month}
        onSelect={(month) => {
          setFilters({ month });
          setDialog(null);
        }}
        onClose={() => setDialog(null)}
      />
      <AccountFilterDialog
        open={dialog === 'accounts'}
        accounts={activeAccounts}
        selected={selectedAccounts}
        onApply={(accountIds) => {
          setFilters({ accountIds });
          setDialog(null);
        }}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

function OverviewContent({
  overview,
  summary,
  trends,
  daily,
  flow,
  balances,
  recent,
  chart,
  onChartChange,
  currentMonth,
  isDesktop,
}: {
  overview: DashboardOverview;
  summary: ProgressSummary;
  trends: UseQueryResult<DashboardTrends>;
  daily: UseQueryResult<DashboardDaily>;
  flow: UseQueryResult<DashboardFlow>;
  balances: UseQueryResult<DashboardAccounts>;
  recent: UseQueryResult<DashboardRecent>;
  chart: TrendChartType;
  onChartChange: (chart: TrendChartType) => void;
  currentMonth: MonthKey;
  isDesktop: boolean;
}) {
  if (overview.accountIds.length === 0 && !overview.filtered) {
    return <OverviewEmptyState kind="no-accounts" />;
  }

  const accountIds = overview.filtered ? overview.accountIds : [];
  const accountBalances = <AccountBalances query={balances} isDesktop={isDesktop} />;
  const recentTransactions = (
    <RecentTransactions
      query={recent}
      month={overview.month}
      accountIds={accountIds}
      currentMonth={currentMonth}
      isDesktop={isDesktop}
    />
  );

  return (
    <>
      <OverviewHero
        overview={overview}
        phase={progressPhase(overview.month, overview.today)}
        trends={trends}
        chart={chart}
        onChartChange={onChartChange}
        isDesktop={isDesktop}
      />
      {overview.hasTransactions ? (
        <>
          <OverviewStats overview={overview} summary={summary} isDesktop={isDesktop} />
          <OverviewWidgets isDesktop={isDesktop}>
            <CategorySpending
              query={trends}
              month={overview.month}
              accountIds={accountIds}
              currentMonth={currentMonth}
              isDesktop={isDesktop}
            />
            <SpendingCalendar
              query={daily}
              accountIds={accountIds}
              currentMonth={currentMonth}
              isDesktop={isDesktop}
            />
            {isDesktop && (
              <MoneyFlow
                query={flow}
                month={overview.month}
                accountIds={accountIds}
                currentMonth={currentMonth}
              />
            )}
            {/* Desktop: 1/3 + 2/3 na mesma linha; celular: as últimas fecham a tela */}
            {accountBalances}
            {recentTransactions}
          </OverviewWidgets>
        </>
      ) : (
        <>
          <OverviewEmptyState kind="no-transactions" />
          {/* Sem transações, os saldos iniciais já valem */}
          <OverviewWidgets isDesktop={isDesktop}>{accountBalances}</OverviewWidgets>
        </>
      )}
    </>
  );
}
