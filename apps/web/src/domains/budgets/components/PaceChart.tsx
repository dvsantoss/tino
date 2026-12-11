import { formatBRL } from '@repo/shared';
import { useState, type PointerEvent } from 'react';

import { PaceTooltip } from '@/domains/budgets/components/PaceTooltip';
import { nearestDay, type PaceChartData } from '@/domains/budgets/utils/pace-chart';
import { cn } from '@/shared/utils/cn';

type PaceChartProps = {
  chart: PaceChartData;
  budgeted: number;
  // Celular: sem eixo, sem legenda e só 1º, hoje e o último dia
  compact?: boolean;
};

// Decorativo: a frase do ritmo, acima, é a informação; o hover só detalha cada dia
export function PaceChart({ chart, budgeted, compact = false }: PaceChartProps) {
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const activePoint = activeDay === null ? undefined : chart.points[activeDay - 1];

  function showNearest(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setActiveDay(nearestDay(event.clientX - rect.left, rect.width, chart.points.length));
  }

  const dates = compact
    ? chart.dates.filter(
        (date, index) => index === 0 || date.isToday || index === chart.dates.length - 1,
      )
    : chart.dates;

  return (
    <div
      aria-hidden="true"
      data-testid="pace-chart"
      className={cn('flex gap-3', compact && 'mt-2.5')}
    >
      {!compact && (
        <div className="relative h-55 w-10 flex-none">
          {chart.ticks.map((tick) => (
            <span
              key={tick.label}
              style={{ top: tick.top }}
              className="absolute right-0 -translate-y-1/2 font-mono text-xs text-muted"
            >
              {tick.label}
            </span>
          ))}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div
          data-testid="pace-chart-area"
          className={cn('relative touch-pan-y', compact ? 'h-30' : 'h-55')}
          onPointerDown={showNearest}
          onPointerMove={showNearest}
          onPointerLeave={() => setActiveDay(null)}
          onPointerCancel={() => setActiveDay(null)}
        >
          {(compact ? [{ label: 'meio', top: '50%' }] : chart.ticks).map((tick) => (
            <div
              key={tick.label}
              style={{ top: tick.top }}
              className="absolute right-0 left-0 border-t border-dashed border-line"
            />
          ))}
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 600 200"
            preserveAspectRatio="none"
            className="absolute inset-0 block animate-chart-reveal motion-reduce:animate-none"
          >
            <path
              d={chart.limit}
              fill="none"
              strokeWidth="1.2"
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
              className="stroke-alert"
            />
            <path
              d={chart.ideal}
              fill="none"
              strokeWidth="1.6"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
              className="stroke-hatch"
            />
            <path d={chart.area} className="fill-ink/6" />
            <path
              d={chart.committed}
              fill="none"
              strokeWidth="1.6"
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
              className="stroke-ink"
            />
            <path
              d={chart.spent}
              fill="none"
              strokeWidth="2.2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-ink"
            />
            {!compact && (
              <path
                d={chart.today}
                fill="none"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                className="stroke-ink"
              />
            )}
          </svg>
          {!compact && (
            <span
              style={{ top: chart.limitTop }}
              className="absolute right-0 -translate-y-[120%] font-mono text-[11px] text-alert"
            >
              ORÇAMENTO {formatBRL(budgeted, { withCents: false })}
            </span>
          )}
          {activePoint && <PaceTooltip point={activePoint} />}
        </div>
        <div className="flex justify-between font-mono text-xs text-muted">
          {dates.map((date) => (
            <span key={date.date} className={cn(date.isToday && 'text-ink')}>
              {date.isToday ? (compact ? 'hoje' : `hoje · ${date.label}`) : date.label}
            </span>
          ))}
        </div>
        {!compact && (
          <div className="flex flex-wrap gap-4.5 font-mono text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-ink" />
              Gasto acumulado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dotted border-ink" />
              Comprometido
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-hatch" />
              Ritmo ideal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t border-dashed border-alert" />
              Limite do mês
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
