import type { CategorySeries } from '@/domains/dashboard/utils/category-stacks';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { cn } from '@/shared/utils/cn';

type LegendItem = { key: string; label: string; className: string; color?: string };

const INCOME_EXPENSE: LegendItem[] = [
  { key: 'income', label: 'Receitas', className: 'bg-ink' },
  { key: 'expense', label: 'Despesas', className: 'border border-hatch bg-paper bg-hatch-lines' },
];

type TrendLegendProps = { chart: TrendChartType; series: CategorySeries[] };

// O "Saldo" é uma linha só e não tem legenda
export function TrendLegend({ chart, series }: TrendLegendProps) {
  if (chart === 'balance') return null;

  const items =
    chart === 'income-expense'
      ? INCOME_EXPENSE
      : series.map(({ id, name, color }) => ({
          key: id,
          label: name,
          className: color ? '' : 'bg-mist',
          color: color ?? undefined,
        }));

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
      {items.map(({ key, label, className, color }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn('size-2.5 flex-none', className)}
            style={color ? { backgroundColor: color } : undefined}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}
