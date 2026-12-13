import {
  TREND_CHART_LABELS,
  TREND_CHART_TYPES,
  type TrendChartType,
} from '@/domains/dashboard/utils/trend-chart-type';
import { cn } from '@/shared/utils/cn';

type TrendChartSelectorProps = {
  value: TrendChartType;
  onChange: (value: TrendChartType) => void;
  isDesktop: boolean;
};

export function TrendChartSelector({ value, onChange, isDesktop }: TrendChartSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Tipo de gráfico"
      className={cn('flex border border-line', !isDesktop && 'w-full')}
    >
      {TREND_CHART_TYPES.map((type, index) => {
        const selected = type === value;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(type)}
            className={cn(
              'focus-ring text-sm whitespace-nowrap',
              isDesktop ? 'h-8.5 px-3' : 'h-11 flex-auto px-2',
              index > 0 && 'border-l border-line',
              selected ? 'bg-ink text-paper' : 'bg-paper text-muted',
            )}
          >
            {TREND_CHART_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}
