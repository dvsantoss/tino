import type { NetWorthPoint } from '@/domains/accounts/services/accounts';
import type { ChartCoordinate } from '@/domains/accounts/utils/net-worth-chart';
import { formatDate } from '@repo/shared';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

type NetWorthTooltipProps = {
  point: NetWorthPoint;
  coordinate: ChartCoordinate;
  isLast: boolean;
};

// Decorativo e sem foco: repete o que o gráfico já mostra
export function NetWorthTooltip({ point, coordinate, isLast }: NetWorthTooltipProps) {
  const left = (coordinate.x / 600) * 100;
  const top = (coordinate.y / 200) * 100;
  // O cartão fica ao lado da linha, do lado onde há mais espaço
  const onRight = left < 50;

  return (
    <div
      aria-hidden="true"
      data-testid="net-worth-tooltip"
      className="pointer-events-none animate-fade-in motion-reduce:animate-none"
    >
      <div
        className="absolute top-0 bottom-0 border-l border-dashed border-ink"
        style={{ left: `${left}%` }}
      />
      <div
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 bg-ink"
        style={{ left: `${left}%`, top: `${top}%` }}
      />
      <div
        className={cn(
          'absolute top-2 z-10 flex flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap',
        )}
        style={
          onRight
            ? { left: `${left}%`, marginLeft: 12 }
            : { right: `${100 - left}%`, marginRight: 12 }
        }
      >
        <span className="font-mono text-xs text-muted">
          {isLast ? 'hoje' : formatDate(point.date, 'shortMonthYear')}
        </span>
        <Money cents={point.amount} className="type-data font-medium" />
      </div>
    </div>
  );
}
