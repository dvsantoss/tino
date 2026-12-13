import type { TrendMonth } from '@/domains/dashboard/services/dashboard';
import { balanceLinePaths, balanceLinePoints } from '@/domains/dashboard/utils/balance-line';
import type { TrendScale } from '@/domains/dashboard/utils/trend-scale';
import { cn } from '@/shared/utils/cn';

type BalanceLineChartProps = {
  months: TrendMonth[];
  scale: TrendScale;
  activeIndex: number | null;
};

// Linha com área suave, como o patrimônio de Contas; os pontos são div para não deformar com o viewBox esticado
export function BalanceLineChart({ months, scale, activeIndex }: BalanceLineChartProps) {
  const points = balanceLinePoints(months, scale);
  const { line, area } = balanceLinePaths(points, scale);

  return (
    <>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 block animate-chart-reveal motion-reduce:animate-none"
      >
        <path d={area} className="fill-ink/5" />
        <path
          d={line}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-ink"
        />
      </svg>
      {points.map((point) => (
        <div
          key={point.index}
          data-testid="balance-point"
          data-active={point.index === activeIndex || undefined}
          // O ponto do mês apontado cresce, com um contorno de papel para se separar da linha
          className={cn(
            'absolute -translate-x-1/2 -translate-y-1/2 bg-ink',
            point.index === activeIndex ? 'size-3 border-2 border-paper' : 'size-1.5',
          )}
          style={{ left: `${point.x}%`, top: `${point.y}%` }}
        />
      ))}
    </>
  );
}
