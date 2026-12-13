import { formatDate } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';

import { BalanceLineChart } from '@/domains/dashboard/components/BalanceLineChart';
import { CategoryStackedBars } from '@/domains/dashboard/components/CategoryStackedBars';
import { IncomeExpenseBars } from '@/domains/dashboard/components/IncomeExpenseBars';
import { TrendChartFrame } from '@/domains/dashboard/components/TrendChartFrame';
import { TrendTable } from '@/domains/dashboard/components/TrendTable';
import { TrendTooltip, type TrendTooltipRow } from '@/domains/dashboard/components/TrendTooltip';
import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';
import { periodMonthLabel } from '@/domains/dashboard/utils/overview-labels';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import type { TrendView } from '@/domains/dashboard/utils/trend-view';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

type TrendChartProps = {
  query: UseQueryResult<DashboardTrends>;
  view: TrendView | null;
  chart: TrendChartType;
  isDesktop: boolean;
};

// Carregando e erro ficam no espaço do gráfico, sem segurar o saldo e a faixa
export function TrendChart({ query, view, chart, isDesktop }: TrendChartProps) {
  const height = isDesktop ? 'h-65' : 'h-42.5';

  if (query.isError) {
    return (
      <div role="alert" className={cn('flex flex-col items-start justify-center gap-3', height)}>
        <p className="type-body">Não foi possível carregar o gráfico.</p>
        <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
      </div>
    );
  }

  if (!query.data || !view) {
    return (
      <p role="status" className={cn('type-body flex items-center text-muted', height)}>
        Carregando gráfico…
      </p>
    );
  }

  const { months, scale, stacks } = view;
  const today = query.data.today;

  function tooltipRows(index: number): { rows: TrendTooltipRow[]; note?: string } {
    const month = months[index]!;
    if (chart === 'income-expense') {
      return {
        rows: [
          { key: 'income', label: 'Receitas', cents: month.income, swatchClassName: 'bg-ink' },
          {
            key: 'expense',
            label: 'Despesas',
            cents: month.expense,
            swatchClassName: 'border border-hatch bg-paper bg-hatch-lines',
          },
        ],
      };
    }
    if (chart === 'balance') {
      const isCurrent = today.startsWith(month.month);
      return {
        rows:
          month.balance === null
            ? []
            : [{ key: 'balance', label: 'Saldo', cents: month.balance, strong: true }],
        note: isCurrent ? `em ${formatDate(today, 'numericDayMonth')}` : undefined,
      };
    }
    const stack = stacks.stacks[index]!;
    const segments = [...stack.segments].sort((a, b) => b.amount - a.amount);
    return {
      rows: [
        ...segments.map(({ seriesId, amount }) => {
          const series = stacks.series.find((item) => item.id === seriesId);
          return {
            key: seriesId,
            label: series?.name ?? '',
            cents: amount,
            swatchClassName: series?.color ? undefined : 'bg-mist',
            swatchColor: series?.color ?? undefined,
          };
        }),
        { key: 'total', label: 'Total', cents: stack.total, strong: true },
      ],
    };
  }

  return (
    <div className="flex flex-col">
      <TrendChartFrame
        view={view}
        isDesktop={isDesktop}
        renderColumn={(index) => {
          if (chart === 'income-expense') {
            return <IncomeExpenseBars month={months[index]!} scale={scale} isDesktop={isDesktop} />;
          }
          if (chart === 'categories') {
            return (
              <CategoryStackedBars
                stack={stacks.stacks[index]!}
                series={stacks.series}
                scale={scale}
                isDesktop={isDesktop}
              />
            );
          }
          return null;
        }}
        renderOverlay={(activeIndex) =>
          chart === 'balance' ? (
            <BalanceLineChart months={months} scale={scale} activeIndex={activeIndex} />
          ) : null
        }
        renderTooltip={(index, left) => {
          const { rows, note } = tooltipRows(index);
          return (
            <TrendTooltip
              title={periodMonthLabel(months[index]!.month)}
              note={note}
              rows={rows}
              left={left}
            />
          );
        }}
      />
      <TrendTable chart={chart} months={months} series={stacks.series} stacks={stacks.stacks} />
    </div>
  );
}
