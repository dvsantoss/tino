import type { UseQueryResult } from '@tanstack/react-query';

import type { ProgressPhase } from '@/domains/budgets/utils/budget-progress';
import { BalanceHero } from '@/domains/dashboard/components/BalanceHero';
import { TrendChart } from '@/domains/dashboard/components/TrendChart';
import { TrendChartSelector } from '@/domains/dashboard/components/TrendChartSelector';
import { TrendLegend } from '@/domains/dashboard/components/TrendLegend';
import type { DashboardOverview, DashboardTrends } from '@/domains/dashboard/services/dashboard';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { buildTrendView } from '@/domains/dashboard/utils/trend-view';

type OverviewHeroProps = {
  overview: DashboardOverview;
  phase: ProgressPhase;
  trends: UseQueryResult<DashboardTrends>;
  chart: TrendChartType;
  onChartChange: (chart: TrendChartType) => void;
  isDesktop: boolean;
};

// Saldo e gráfico: lado a lado com o gráfico embaixo no desktop; em seções seguidas no celular
export function OverviewHero({
  overview,
  phase,
  trends,
  chart,
  onChartChange,
  isDesktop,
}: OverviewHeroProps) {
  const balance = <BalanceHero overview={overview} phase={phase} />;
  // Sem transações, o estado vazio da T21 fica no lugar da faixa e não há gráfico
  if (!overview.hasTransactions) {
    return isDesktop ? <div className="px-8 pt-8 pb-7">{balance}</div> : balance;
  }

  const view = trends.data ? buildTrendView(trends.data, chart, isDesktop) : null;
  const selector = (
    <TrendChartSelector value={chart} onChange={onChartChange} isDesktop={isDesktop} />
  );
  const legend = <TrendLegend chart={chart} series={view?.stacks.series ?? []} />;
  const trendChart = <TrendChart query={trends} view={view} chart={chart} isDesktop={isDesktop} />;

  if (isDesktop) {
    return (
      <section aria-label="Saldo e fluxo mensal" className="flex flex-col gap-7 px-8 pt-8 pb-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          {balance}
          <div className="flex flex-col items-end gap-3">
            {selector}
            {view && legend}
          </div>
        </div>
        {trendChart}
      </section>
    );
  }

  return (
    <>
      {balance}
      <section aria-label="Receitas e despesas" className="flex flex-col gap-3.5 px-5 pt-4 pb-5.5">
        {selector}
        {trendChart}
        {view && chart === 'categories' && legend}
      </section>
    </>
  );
}
