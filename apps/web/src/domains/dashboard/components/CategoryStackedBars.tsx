import type { CategorySeries, CategoryStack } from '@/domains/dashboard/utils/category-stacks';
import { toPercent, type TrendScale } from '@/domains/dashboard/utils/trend-scale';
import { cn } from '@/shared/utils/cn';

type CategoryStackedBarsProps = {
  stack: CategoryStack;
  series: CategorySeries[];
  scale: TrendScale;
  isDesktop: boolean;
};

// Uma barra da largura das duas de receitas × despesas, com a maior categoria embaixo
export function CategoryStackedBars({ stack, series, scale, isDesktop }: CategoryStackedBarsProps) {
  if (stack.total === 0) return null;

  return (
    <div
      className={cn('flex flex-col-reverse gap-px', isDesktop ? 'w-[64%] max-w-12' : 'w-7.75')}
      style={{ height: `${toPercent(stack.total, scale)}%` }}
    >
      {stack.segments.map(({ seriesId, amount }) => {
        const color = series.find((item) => item.id === seriesId)?.color;
        return (
          <div
            key={seriesId}
            data-testid="category-segment"
            className={cn('min-h-px', !color && 'bg-mist')}
            style={{
              height: `${(amount / stack.total) * 100}%`,
              ...(color ? { backgroundColor: color } : {}),
            }}
          />
        );
      })}
    </div>
  );
}
