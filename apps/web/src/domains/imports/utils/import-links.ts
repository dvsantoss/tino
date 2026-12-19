import { monthPeriod, today, type IsoDate } from '@repo/shared';

import {
  defaultFilters,
  serializeStatementFilters,
} from '@/domains/transactions/utils/statement-filters';

// O extrato filtrado pelo lote, no período da data mais antiga à mais recente dele
export function importStatementUrl(batchId: string, firstDate: IsoDate, lastDate: IsoDate): string {
  const currentMonth = monthPeriod(today());
  const query = serializeStatementFilters(
    {
      ...defaultFilters(currentMonth),
      period: { start: firstDate, end: lastDate },
      importBatchId: batchId,
    },
    currentMonth,
  );
  return `/transacoes?${query}`;
}

// Menor e maior data ISO das linhas importadas
export function datesRange(dates: IsoDate[]): { first: IsoDate; last: IsoDate } | null {
  if (dates.length === 0) return null;
  const sorted = [...dates].sort();
  return { first: sorted[0]!, last: sorted.at(-1)! };
}
