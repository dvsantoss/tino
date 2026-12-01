import { formatDate } from '@repo/shared';

import type { NetWorthPoint } from '@/domains/accounts/services/accounts';

const WIDTH = 600;
const HEIGHT = 200;
const TOP = 10;
const BOTTOM = 190;

const round = (value: number) => Math.round(value * 100) / 100;

export type NetWorthVariation = {
  direction: 'up' | 'down' | 'flat';
  // Sempre positivo: a direção diz o sinal
  amount: number;
};

export type ChartCoordinate = { x: number; y: number };

// Posição de cada ponto no viewBox 0 0 600 200, na escala da própria série; série constante fica no meio
export function netWorthChartCoordinates(points: NetWorthPoint[]): ChartCoordinate[] {
  const values = points.map((point) => point.amount);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = points.length > 1 ? WIDTH / (points.length - 1) : 0;

  return values.map((value, index) => ({
    x: round(index * step),
    y: round(
      max === min ? (TOP + BOTTOM) / 2 : BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP),
    ),
  }));
}

export function netWorthChartPaths(points: NetWorthPoint[]): { line: string; area: string } {
  if (points.length === 0) return { line: '', area: '' };

  const line = netWorthChartCoordinates(points)
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`)
    .join(' ');

  return { line, area: `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z` };
}

// Ponto mais próximo de uma posição horizontal (px) dentro de um gráfico de `width` px
export function nearestPointIndex(offsetX: number, width: number, count: number): number {
  if (count <= 1 || width <= 0) return 0;
  const index = Math.round((offsetX / width) * (count - 1));
  return Math.min(Math.max(index, 0), count - 1);
}

// Hoje menos o primeiro ponto
export function netWorthVariation(points: NetWorthPoint[]): NetWorthVariation {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return { direction: 'flat', amount: 0 };

  const difference = last.amount - first.amount;
  if (difference === 0) return { direction: 'flat', amount: 0 };
  return { direction: difference > 0 ? 'up' : 'down', amount: Math.abs(difference) };
}

export function netWorthMonthLabels(points: NetWorthPoint[]): string[] {
  return points.map((point) => formatDate(point.date, 'shortMonth'));
}
