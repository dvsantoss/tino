import { dayOfWeek, parseIsoDate, type DateParts, type IsoDate } from './dates.ts';

export type DateFormat =
  | 'numericDayMonth'
  | 'numeric'
  | 'shortDayMonth'
  | 'shortDayMonthYear'
  | 'weekday'
  | 'shortWeekday'
  | 'longDay'
  | 'month'
  | 'monthYear'
  | 'shortMonth'
  | 'shortMonthYear';

// Tabelas próprias: o Intl escreve "sexta-feira" e "sex.", e o design usa "Sexta" e "Sex"
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const SHORT_MONTHS = MONTHS.map((name) => name.slice(0, 3));
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const SHORT_WEEKDAYS = WEEKDAYS.map((name) => name.slice(0, 3));

const pad = (value: number) => String(value).padStart(2, '0');

const FORMATS: Record<DateFormat, (parts: DateParts, date: IsoDate) => string> = {
  numericDayMonth: ({ month, day }) => `${pad(day)}/${pad(month)}`,
  numeric: ({ year, month, day }) => `${pad(day)}/${pad(month)}/${year}`,
  shortDayMonth: ({ month, day }) => `${day} ${SHORT_MONTHS[month - 1]}`,
  shortDayMonthYear: ({ year, month, day }) => `${day} ${SHORT_MONTHS[month - 1]} ${year}`,
  weekday: ({ month, day }, date) =>
    `${WEEKDAYS[dayOfWeek(date)]}, ${day} ${SHORT_MONTHS[month - 1]}`,
  shortWeekday: ({ month, day }, date) =>
    `${SHORT_WEEKDAYS[dayOfWeek(date)]} · ${day} ${SHORT_MONTHS[month - 1]}`,
  longDay: ({ month, day }) => `${day === 1 ? '1º' : day} de ${MONTHS[month - 1]}`,
  month: ({ month }) => MONTHS[month - 1] ?? '',
  monthYear: ({ year, month }) => `${MONTHS[month - 1]} ${year}`,
  shortMonth: ({ month }) => SHORT_MONTHS[month - 1] ?? '',
  shortMonthYear: ({ year, month }) => `${SHORT_MONTHS[month - 1]} ${year}`,
};

/** 'YYYY-MM-DD' → texto de exibição nos formatos do design ("21/11", "Sábado, 21 nov"…) */
export function formatDate(date: IsoDate, format: DateFormat): string {
  return FORMATS[format](parseIsoDate(date), date);
}
