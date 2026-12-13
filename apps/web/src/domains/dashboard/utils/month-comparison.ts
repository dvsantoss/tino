import type { Direction } from '@/domains/dashboard/utils/balance-variation';

export type FlowKind = 'income' | 'expense';
export type ComparisonTone = 'positive' | 'alert' | 'neutral';

export type MonthComparison =
  | { kind: 'change'; direction: Direction; percent: number; tone: ComparisonTone }
  | { kind: 'no-previous' };

// A cor segue o efeito no bolso: receita subindo e despesa caindo são boas notícias
export function compareWithPrevious(
  current: number,
  previous: number,
  flow: FlowKind,
): MonthComparison {
  if (previous === 0) return { kind: 'no-previous' };

  const difference = current - previous;
  const direction: Direction = difference > 0 ? 'up' : difference < 0 ? 'down' : 'flat';
  const good = flow === 'income' ? 'up' : 'down';
  const tone: ComparisonTone =
    direction === 'flat' ? 'neutral' : direction === good ? 'positive' : 'alert';
  return { kind: 'change', direction, percent: Math.abs(difference) / previous, tone };
}
