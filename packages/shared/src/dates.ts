/** Dia do calendário no formato YYYY-MM-DD, sem hora e sem fuso */
export type IsoDate = string;

export type DateParts = { year: number; month: number; day: number };

/** Fuso em que o app decide que dia é "hoje", no web e na API */
export const APP_TIME_ZONE = 'America/Sao_Paulo';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const todayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/** Quantidade de dias do mês (1–12) */
export function daysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  const days = DAYS_IN_MONTH[month - 1];
  if (days === undefined) throw new RangeError(`Mês inválido: ${month}`);
  return days;
}

function isValidParts({ year, month, day }: DateParts): boolean {
  return (
    Number.isInteger(year) &&
    year >= 1 &&
    year <= 9999 &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(day) &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

function matchParts(text: string): DateParts | null {
  const match = ISO_DATE.exec(text);
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidParts(parts) ? parts : null;
}

/** Texto no formato YYYY-MM-DD com um dia que existe no calendário */
export function isIsoDate(text: string): boolean {
  return matchParts(text) !== null;
}

/** 'YYYY-MM-DD' → ano, mês (1–12) e dia */
export function parseIsoDate(date: IsoDate): DateParts {
  const parts = matchParts(date);
  if (!parts) throw new RangeError(`Data inválida: ${date}`);
  return parts;
}

/** Ano, mês (1–12) e dia → 'YYYY-MM-DD' */
export function makeIsoDate(year: number, month: number, day: number): IsoDate {
  if (!isValidParts({ year, month, day })) {
    throw new RangeError(`Data inválida: ${year}-${month}-${day}`);
  }
  const pad = (value: number, size: number) => String(value).padStart(size, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** 'YYYY-MM-DD' → Date à meia-noite UTC, que é como o Prisma grava e lê um @db.Date */
export function toDbDate(date: IsoDate): Date {
  parseIsoDate(date);
  return new Date(`${date}T00:00:00.000Z`);
}

/** Date de um @db.Date → 'YYYY-MM-DD', lido em UTC para não deslocar o dia */
export function fromDbDate(value: Date): IsoDate {
  if (Number.isNaN(value.getTime())) throw new RangeError('Data inválida vinda do banco');
  return value.toISOString().slice(0, 10);
}

/** Dia de `now` no fuso do app; às 22h de 30/11 em São Paulo ainda é 30/11, embora já seja 01/12 em UTC */
export function today(now: Date = new Date()): IsoDate {
  const parts = todayFormatter.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((item) => item.type === type)?.value);
  return makeIsoDate(part('year'), part('month'), part('day'));
}

/** Desloca `offset` meses, limitando o dia ao fim do mês de destino (31/01 + 1 → 28/02) */
export function addMonths(date: IsoDate, offset: number): IsoDate {
  if (!Number.isInteger(offset)) throw new RangeError(`Deslocamento de meses inválido: ${offset}`);
  const { year, month, day } = parseIsoDate(date);
  const index = year * 12 + (month - 1) + offset;
  const targetYear = Math.floor(index / 12);
  const targetMonth = index - targetYear * 12 + 1;
  return makeIsoDate(targetYear, targetMonth, Math.min(day, daysInMonth(targetYear, targetMonth)));
}

/** Desloca `offset` dias corridos (31/12 + 1 → 01/01); sem fuso, pelas datas UTC */
export function addDays(date: IsoDate, offset: number): IsoDate {
  if (!Number.isInteger(offset)) throw new RangeError(`Deslocamento de dias inválido: ${offset}`);
  return fromDbDate(new Date(toDbDate(date).getTime() + offset * MS_PER_DAY));
}

/** Dias corridos de `from` até `to` (negativo se `to` vem antes); sem fuso, pelas datas UTC */
export function diffInDays(from: IsoDate, to: IsoDate): number {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / MS_PER_DAY);
}

/** Dia da semana: 0 = domingo … 6 = sábado. Usa getters UTC, que não dependem do fuso da máquina */
export function dayOfWeek(date: IsoDate): number {
  return toDbDate(date).getUTCDay();
}
