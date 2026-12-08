import { formatDate, monthStart, type IsoDate } from '@repo/shared';

import type { CategoryHistory } from '@/domains/transactions/services/transactions';

export type HistoryBar = {
  month: IsoDate;
  // "nov"
  label: string;
  total: number;
  // Altura em % do maior mês
  height: number;
  // O mês da transação: a última barra, na cor da categoria
  highlighted: boolean;
};

// Diferença menor que isso conta como "na média"
const AVERAGE_TOLERANCE = 0.05;

export function historyBars({ months }: CategoryHistory): HistoryBar[] {
  const highest = Math.max(0, ...months.map(({ total }) => total));
  return months.map(({ month, total }, index) => ({
    month,
    label: formatDate(month, 'shortMonth'),
    total,
    height: highest === 0 ? 0 : (total / highest) * 100,
    highlighted: index === months.length - 1,
  }));
}

export type HistoryAverage = {
  total: number;
  // Altura em % do maior mês, na mesma escala das barras
  height: number;
};

// Média dos meses antes do da transação; null quando nenhum deles teve lançamento
export function historyAverage({ months }: CategoryHistory): HistoryAverage | null {
  const previous = months.slice(0, -1);
  if (previous.every(({ total }) => total === 0)) return null;

  const total = Math.round(previous.reduce((sum, { total }) => sum + total, 0) / previous.length);
  const highest = Math.max(...months.map(({ total }) => total));
  return { total, height: (total / highest) * 100 };
}

// "Novembro já está 21% acima da média de Lazer." comparando com a média dos meses anteriores
export function historyComparison(history: CategoryHistory, today: IsoDate): string | null {
  const current = history.months.at(-1);
  const average = historyAverage(history)?.total;
  if (!current || average === undefined) return null;

  const difference = (current.total - average) / average;
  const name = formatDate(current.month, 'month');
  const month = name.charAt(0).toUpperCase() + name.slice(1);
  // O mês em curso ainda pode mudar; o passado já fechou
  const verb = current.month === monthStart(today) ? 'já está' : 'ficou';

  if (Math.abs(difference) < AVERAGE_TOLERANCE) {
    return `${month} ${verb} na média de ${history.name}.`;
  }
  const percent = Math.round(Math.abs(difference) * 100);
  const direction = difference > 0 ? 'acima' : 'abaixo';
  return `${month} ${verb} ${percent}% ${direction} da média de ${history.name}.`;
}
