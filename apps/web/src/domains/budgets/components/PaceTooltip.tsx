import { formatDate } from '@repo/shared';

import type { PacePoint } from '@/domains/budgets/utils/pace-chart';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

// Decorativo e sem foco, como o do patrimônio: a frase do ritmo continua sendo a informação
export function PaceTooltip({ point }: { point: PacePoint }) {
  const left = (point.x / 600) * 100;
  const top = (point.y / 200) * 100;
  // O cartão fica do lado da linha onde há mais espaço
  const onRight = left < 50;
  const label = formatDate(point.date, 'numericDayMonth');

  return (
    <div
      aria-hidden="true"
      data-testid="pace-tooltip"
      className="pointer-events-none animate-fade-in motion-reduce:animate-none"
    >
      <div
        className="absolute top-0 bottom-0 border-l border-dashed border-ink"
        style={{ left: `${left}%` }}
      />
      <div
        className={cn(
          'absolute size-2 -translate-x-1/2 -translate-y-1/2',
          point.kind === 'spent' ? 'bg-ink' : 'border border-ink bg-paper',
        )}
        style={{ left: `${left}%`, top: `${top}%` }}
      />
      <div
        className="absolute top-2 z-10 flex flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap"
        style={
          onRight
            ? { left: `${left}%`, marginLeft: 12 }
            : { right: `${100 - left}%`, marginRight: 12 }
        }
      >
        <span className="font-mono text-xs text-muted">
          {point.isToday ? `hoje · ${label}` : label}
        </span>
        <span className="type-data">
          {point.kind === 'spent' ? 'Gasto ' : 'Com o comprometido '}
          <Money cents={point.total} className="font-medium" />
        </span>
        <span className="type-note text-muted">
          Ritmo ideal <Money cents={point.ideal} />
        </span>
      </div>
    </div>
  );
}
