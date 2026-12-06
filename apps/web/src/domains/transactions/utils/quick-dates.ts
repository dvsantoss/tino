import { addDays, formatDate, parseIsoDate, today, type IsoDate } from '@repo/shared';

export type QuickDate = 'today' | 'yesterday';

export const QUICK_DATE_LABELS: Record<QuickDate, string> = { today: 'Hoje', yesterday: 'Ontem' };

// "Hoje" e "Ontem" no fuso do app, nunca no relógio da máquina
export function quickDates(now: Date = new Date()): Record<QuickDate, IsoDate> {
  const current = today(now);
  return { today: current, yesterday: addDays(current, -1) };
}

export function quickDateOf(date: IsoDate, now: Date = new Date()): QuickDate | null {
  const dates = quickDates(now);
  if (date === dates.today) return 'today';
  if (date === dates.yesterday) return 'yesterday';
  return null;
}

// Linha Data do celular: "Ontem, 21 nov"; outro ano leva o ano junto
export function formatDateRow(date: IsoDate, now: Date = new Date()): string {
  const quick = quickDateOf(date, now);
  const sameYear = parseIsoDate(date).year === parseIsoDate(today(now)).year;
  const day = formatDate(date, sameYear ? 'shortDayMonth' : 'shortDayMonthYear');
  return quick ? `${QUICK_DATE_LABELS[quick]}, ${day}` : day;
}
