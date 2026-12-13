import {
  addMonths,
  daysInMonth,
  isIsoDate,
  makeIsoDate,
  parseIsoDate,
  type IsoDate,
} from './dates.ts';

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

/** Um mês do calendário, como `2026-11`: o mês do orçamento na URL, na API e no web */
export type MonthKey = string;

const MONTH_KEY_PATTERN = /^\d{4}-\d{2}$/;

export function isMonthKey(text: string): boolean {
  return MONTH_KEY_PATTERN.test(text) && isIsoDate(`${text}-01`);
}

export function toMonthKey(date: IsoDate): MonthKey {
  return date.slice(0, 7);
}

/** Dia 1 do mês, como o banco guarda */
export function monthKeyToDate(month: MonthKey): IsoDate {
  return `${month}-01`;
}

export function shiftMonthKey(month: MonthKey, offset: number): MonthKey {
  return toMonthKey(addMonths(monthKeyToDate(month), offset));
}

// Último mês de uma janela de `size` meses que termina no mês atual, andando o mínimo para incluir o escolhido
export function monthWindowEnd(selected: MonthKey, current: MonthKey, size: number): MonthKey {
  if (selected > current) return selected;
  const first = shiftMonthKey(current, 1 - size);
  return selected < first ? shiftMonthKey(selected, size - 1) : current;
}
