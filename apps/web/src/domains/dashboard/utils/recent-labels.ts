import { addDays, formatDate, type IsoDate } from '@repo/shared';

import { QUICK_DATE_LABELS } from '@/domains/transactions/utils/quick-dates';

// Dia da linha no celular: "Hoje", "Ontem" ou "20 nov", pelo hoje da API
export function recentDayLabel(date: IsoDate, today: IsoDate): string {
  if (date === today) return QUICK_DATE_LABELS.today;
  if (date === addDays(today, -1)) return QUICK_DATE_LABELS.yesterday;
  return formatDate(date, 'shortDayMonth');
}
