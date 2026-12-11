import { addMonths, formatDate, type IsoDate } from '@repo/shared';

const WIDTH = 120;
const TOP = 4;
const BOTTOM = 36;

const round = (value: number) => Math.round(value * 100) / 100;

export type SparklinePoint = { x: number; y: number };

// Pontos no viewBox 0 0 120 40, na escala da própria série; série constante fica no meio
export function sparklinePoints(values: number[]): SparklinePoint[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = values.length > 1 ? WIDTH / (values.length - 1) : 0;

  return values.map((value, index) => ({
    x: round(index * step),
    y: round(
      max === min ? (TOP + BOTTOM) / 2 : BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP),
    ),
  }));
}

export function sparklinePath(values: number[]): string {
  return sparklinePoints(values)
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`)
    .join(' ');
}

// Os pontos são os fins dos meses anteriores e o dia de hoje, como o saldo da API
export function sparklineLabel(index: number, count: number, day: IsoDate): string {
  if (index === count - 1) return 'hoje';
  return formatDate(addMonths(day, index - (count - 1)), 'shortMonthYear');
}
