import { formatDate, monthKeyToDate } from '@repo/shared';
import { useState } from 'react';

import type { HistoryBar, HistoryBarTone } from '@/domains/budgets/utils/history-bars';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

const TONE_CLASSES: Record<HistoryBarTone, string> = {
  current: 'bg-ink',
  'current-alert': 'bg-alert',
  over: 'bg-alert/50',
  base: 'bg-mist',
};

// Decorativo: o gasto e o percentual da linha são a informação; o hover detalha cada mês
export function HistoryBars({ bars }: { bars: HistoryBar[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? undefined : bars[activeIndex];

  return (
    <div
      aria-hidden="true"
      data-testid="history-bars"
      className="relative flex h-7 w-24 items-end gap-0.75"
      onPointerLeave={() => setActiveIndex(null)}
    >
      {bars.map((bar, index) => (
        <div
          key={bar.month}
          data-tone={bar.tone}
          onPointerEnter={() => setActiveIndex(index)}
          onPointerDown={() => setActiveIndex(index)}
          // A faixa toda é alvo do hover, também no mês sem gasto
          className="flex h-full flex-1 items-end"
        >
          <div
            style={{ height: bar.height, animationDelay: `${index * 40}ms` }}
            className={cn(
              'w-full origin-bottom animate-grow-y transition-opacity motion-reduce:animate-none',
              TONE_CLASSES[bar.tone],
              activeIndex !== null && activeIndex !== index && 'opacity-40',
            )}
          />
        </div>
      ))}
      {active && (
        <div
          data-testid="history-tooltip"
          className="pointer-events-none absolute top-1/2 right-full z-10 mr-2 flex -translate-y-1/2 animate-fade-in flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap motion-reduce:animate-none"
        >
          <span className="font-mono text-xs text-muted">
            {formatDate(monthKeyToDate(active.month), 'shortMonthYear')}
          </span>
          <span className="type-data">
            <Money cents={active.spent} className="font-medium" />
            {active.budget === null ? (
              <span className="text-muted"> · sem orçamento</span>
            ) : (
              <>
                {' de '}
                <Money cents={active.budget} />
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
