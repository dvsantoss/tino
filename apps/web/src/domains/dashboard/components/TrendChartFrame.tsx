import { useState, type PointerEvent, type ReactNode } from 'react';

import { columnAt, monthAxisLabel } from '@/domains/dashboard/utils/trend-months';
import { toPercent } from '@/domains/dashboard/utils/trend-scale';
import type { TrendView } from '@/domains/dashboard/utils/trend-view';
import { cn } from '@/shared/utils/cn';

type TrendChartFrameProps = {
  view: TrendView;
  isDesktop: boolean;
  // Conteúdo de cada coluna, alinhado ao fundo (as barras)
  renderColumn?: (index: number) => ReactNode;
  // Desenho sobre todas as colunas (a linha do saldo), sabendo o mês apontado
  renderOverlay?: (activeIndex: number | null) => ReactNode;
  renderTooltip: (index: number, left: number) => ReactNode;
};

// Eixo, grade, colunas dos meses com o destaque, rótulos e o ponteiro: o que os três tipos têm em comum
export function TrendChartFrame({
  view,
  isDesktop,
  renderColumn,
  renderOverlay,
  renderTooltip,
}: TrendChartFrameProps) {
  const { months, selectedIndex, scale } = view;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const top = (value: number) => `${100 - toPercent(value, scale)}%`;
  const center = (index: number) => ((index + 0.5) / months.length) * 100;

  function pickColumn(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setActiveIndex(columnAt(event.clientX - rect.left, rect.width, months.length));
  }

  return (
    <div aria-hidden="true" data-testid="trend-chart" className="flex gap-3">
      {isDesktop && (
        <div className="relative h-65 w-8.5 flex-none">
          {scale.ticks.map((tick) => (
            <span
              key={tick.value}
              className="absolute right-0 -translate-y-1/2 font-mono text-xs text-muted"
              style={{ top: top(tick.value) }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      )}

      <div className={cn('flex min-w-0 flex-1 flex-col', isDesktop ? 'gap-2.5' : 'gap-2')}>
        <div
          data-testid="trend-chart-area"
          className={cn('relative touch-pan-y', isDesktop ? 'h-65' : 'h-42.5')}
          onPointerDown={pickColumn}
          onPointerMove={pickColumn}
          onPointerLeave={() => setActiveIndex(null)}
          onPointerCancel={() => setActiveIndex(null)}
        >
          <div className="absolute inset-0 flex">
            {months.map((item, index) => (
              <div
                key={item.month}
                data-selected={index === selectedIndex || undefined}
                className={cn(
                  'flex h-full flex-1 items-end justify-center',
                  isDesktop ? 'gap-1' : 'gap-0.75',
                  index === selectedIndex && 'bg-surface',
                )}
              >
                {renderColumn?.(index)}
              </div>
            ))}
          </div>
          {scale.ticks.map((tick) => (
            <div
              key={tick.value}
              className="absolute right-0 left-0 border-t border-dashed border-line"
              style={{ top: top(tick.value) }}
            />
          ))}
          {scale.min < 0 && (
            <div className="absolute right-0 left-0 border-t border-mist" style={{ top: top(0) }} />
          )}
          {activeIndex !== null && (
            // Guia do mês apontado, como no gráfico de patrimônio de Contas
            <div
              data-testid="trend-guide"
              className="absolute top-0 bottom-0 border-l border-dashed border-ink"
              style={{ left: `${center(activeIndex)}%` }}
            />
          )}
          {renderOverlay?.(activeIndex)}
          {activeIndex !== null && renderTooltip(activeIndex, center(activeIndex))}
        </div>

        <div className="flex">
          {months.map((item, index) => (
            <span
              key={item.month}
              className={cn(
                'flex-1 text-center font-mono text-xs',
                index === selectedIndex ? 'text-ink' : 'text-muted',
              )}
            >
              {monthAxisLabel(item.month, index === selectedIndex, isDesktop)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
