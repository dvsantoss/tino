import { addMonths, daysInMonth, makeIsoDate, parseIsoDate, type IsoDate } from './dates.ts';

/** Intervalo fechado de dias: `start` e `end` entram (date >= start AND date <= end) */
export type Period = { start: IsoDate; end: IsoDate };

export function monthStart(date: IsoDate): IsoDate {
  const { year, month } = parseIsoDate(date);
  return makeIsoDate(year, month, 1);
}

export function monthEnd(date: IsoDate): IsoDate {
  const { year, month } = parseIsoDate(date);
  return makeIsoDate(year, month, daysInMonth(year, month));
}

/** O mês inteiro da data */
export function monthPeriod(date: IsoDate): Period {
  return { start: monthStart(date), end: monthEnd(date) };
}

export function previousMonth(date: IsoDate): Period {
  return monthPeriod(addMonths(monthStart(date), -1));
}

/** `count` meses terminando no mês da data, do mais antigo ao atual, e o intervalo que os cobre */
export function lastMonths(count: number, date: IsoDate): { months: Period[]; period: Period } {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`Quantidade de meses inválida: ${count}`);
  }
  const first = monthStart(date);
  const months = Array.from({ length: count }, (_, index) =>
    monthPeriod(addMonths(first, index - count + 1)),
  );
  return { months, period: { start: months[0]!.start, end: monthEnd(date) } };
}
