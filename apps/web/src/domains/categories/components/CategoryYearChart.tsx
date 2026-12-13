'use client';

import { formatBRL, formatDate } from '@repo/shared';

import { CategoryTooltip } from '@/domains/categories/components/CategoryTooltip';
import { useActiveItem } from '@/domains/categories/hooks/useActiveItem';
import type { CategoryDetail } from '@/domains/categories/services/categories';
import {
  averageLabel,
  budgetUsageLabel,
  entryCountLabel,
  roundBRL,
  yearAverage,
  yearChart,
  type YearBar,
} from '@/domains/categories/utils/category-detail';
import { cn } from '@/shared/utils/cn';

type CategoryYearChartProps = { detail: CategoryDetail; color: string };

// "Últimos 12 meses": barras hachuradas, o mês atual na cor da categoria e a linha do orçamento
export function CategoryYearChart({ detail, color }: CategoryYearChartProps) {
  const { bars, budgetHeight } = yearChart(detail);
  const average = yearAverage(detail.months);
  const { activeIndex, containerRef, itemProps } = useActiveItem<HTMLUListElement>();
  const active = activeIndex === null ? undefined : bars[activeIndex];

  const summary = [
    average !== null && `média ${formatBRL(average, { sign: 'none' })}`,
    detail.budget !== null && `orçamento ${roundBRL(detail.budget)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const barLines = (bar: YearBar) =>
    [
      formatBRL(bar.total, { sign: 'none' }),
      entryCountLabel(bar.count),
      bar.total > 0 && averageLabel(bar.total, average),
      bar.current && detail.budget !== null && budgetUsageLabel(bar.total, detail.budget),
    ].filter((line): line is string => Boolean(line));

  // Centro da barra em %, e o cartão do lado com mais espaço
  const activeLeft = activeIndex === null ? 0 : ((activeIndex + 0.5) / bars.length) * 100;

  return (
    <section aria-labelledby="category-year-title" className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="category-year-title" className="type-section-title">
          Últimos 12 meses
        </h2>
        {summary && <span className="type-note text-muted">{summary}</span>}
      </div>

      <div className="relative h-45">
        <ul ref={containerRef} className="flex h-full items-end gap-1 sm:gap-2.5">
          {bars.map((bar, index) => (
            <li key={bar.month} {...itemProps(index)} className="flex h-full flex-1 items-end">
              <span className="sr-only">
                {[formatDate(bar.month, 'shortMonthYear'), ...barLines(bar)].join(', ')}
              </span>
              <span
                aria-hidden="true"
                data-current={bar.current || undefined}
                className={cn(
                  'w-full origin-bottom animate-grow-y transition-opacity motion-reduce:animate-none',
                  !bar.current && bar.height > 0 && 'border border-hatch bg-hatch-lines',
                  activeIndex !== null && activeIndex !== index && 'opacity-40',
                )}
                style={{
                  height: `${bar.height}%`,
                  backgroundColor: bar.current ? color : undefined,
                  animationDelay: `${index * 30}ms`,
                }}
              />
            </li>
          ))}
        </ul>
        {budgetHeight !== null && (
          <div
            aria-hidden="true"
            data-testid="budget-line"
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-alert"
            style={{ bottom: `${budgetHeight}%` }}
          />
        )}
        {active && (
          <CategoryTooltip
            title={formatDate(active.month, 'shortMonthYear')}
            lines={barLines(active)}
            className="top-2"
            style={
              activeLeft < 50
                ? { left: `${activeLeft}%`, marginLeft: 16 }
                : { right: `${100 - activeLeft}%`, marginRight: 16 }
            }
          />
        )}
      </div>

      <div aria-hidden="true" className="flex gap-1 sm:gap-2.5">
        {bars.map((bar) => (
          <span
            key={bar.month}
            className={cn('type-note flex-1 text-center', bar.current ? 'text-ink' : 'text-muted')}
          >
            <span className="sm:hidden">{bar.initial}</span>
            <span className="hidden sm:inline">{bar.label}</span>
          </span>
        ))}
      </div>
    </section>
  );
}
