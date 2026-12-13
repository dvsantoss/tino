import type { TrendMonth } from '@/domains/dashboard/services/dashboard';
import { toPercent, type TrendScale } from '@/domains/dashboard/utils/trend-scale';

// x e y de 0 a 100, no viewBox 0 0 100 100 (y cresce para baixo); x é o centro da coluna
export type BalancePoint = { index: number; x: number; y: number };

const round = (value: number) => Math.round(value * 100) / 100;

// Só os meses com saldo: a linha para no último mês até hoje
export function balanceLinePoints(months: TrendMonth[], scale: TrendScale): BalancePoint[] {
  return months.flatMap(({ balance }, index) =>
    balance === null
      ? []
      : [
          {
            index,
            x: round(((index + 0.5) / months.length) * 100),
            y: round(100 - toPercent(balance, scale)),
          },
        ],
  );
}

// A área vai da linha até o zero da escala
export function balanceLinePaths(
  points: BalancePoint[],
  scale: TrendScale,
): { line: string; area: string } {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return { line: '', area: '' };

  const line = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  const zeroY = round(100 - toPercent(0, scale));
  return { line, area: `${line} L${last.x} ${zeroY} L${first.x} ${zeroY} Z` };
}
