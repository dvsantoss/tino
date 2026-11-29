import { diffInDays, formatDate, parseIsoDate, type IsoDate } from '@repo/shared';

// Texto da coluna "atualizado": a data da última transação em relação a `day`
export function formatLastActivity(date: IsoDate | null, day: IsoDate): string {
  if (date === null) return 'sem transações';

  const days = diffInDays(date, day);
  if (days <= 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7) return `há ${days} dias`;

  const sameYear = parseIsoDate(date).year === parseIsoDate(day).year;
  return formatDate(date, sameYear ? 'shortDayMonth' : 'shortDayMonthYear');
}
