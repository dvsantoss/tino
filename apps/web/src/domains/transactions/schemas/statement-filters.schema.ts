import {
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  monthPeriod,
  toCents,
  TRANSACTION_MESSAGES,
  TRANSACTION_TYPES,
} from '@repo/shared';
import { z } from 'zod';

import { normalizeTypes } from '@/domains/transactions/utils/statement-filters';

// Valor opcional, sem sinal, como digitado; vazio é "sem limite"
const amountBound = z.string().transform((text, ctx) => {
  const trimmed = text.trim();
  if (trimmed === '') return null;

  const cents = toCents(trimmed);
  if (cents === null || cents < 0) {
    ctx.addIssue({ code: 'custom', message: TRANSACTION_MESSAGES.amountInvalid });
    return z.NEVER;
  }
  if (cents > MAX_TRANSACTION_AMOUNT) {
    ctx.addIssue({ code: 'custom', message: TRANSACTION_MESSAGES.amountTooLarge });
    return z.NEVER;
  }
  return cents;
});

const isoDate = z.string().refine(isIsoDate, TRANSACTION_MESSAGES.dateInvalid);

// Rascunho do modal "Filtros": o mês escolhido ou um intervalo, e os textos dos valores
export const filtersDraftSchema = z
  .object({
    periodMode: z.enum(['month', 'custom']),
    month: isoDate,
    from: z.string(),
    to: z.string(),
    accountIds: z.array(z.string()),
    categoryIds: z.array(z.string()),
    tagIds: z.array(z.string()),
    types: z.array(z.enum(TRANSACTION_TYPES)),
    minAmount: amountBound,
    maxAmount: amountBound,
  })
  .superRefine((draft, ctx) => {
    if (draft.periodMode === 'custom') {
      if (!isIsoDate(draft.from)) {
        ctx.addIssue({ code: 'custom', path: ['from'], message: TRANSACTION_MESSAGES.dateInvalid });
      }
      if (!isIsoDate(draft.to)) {
        ctx.addIssue({ code: 'custom', path: ['to'], message: TRANSACTION_MESSAGES.dateInvalid });
      }
      if (isIsoDate(draft.from) && isIsoDate(draft.to) && draft.from > draft.to) {
        ctx.addIssue({
          code: 'custom',
          path: ['to'],
          message: TRANSACTION_MESSAGES.periodOrderInvalid,
        });
      }
    }
    const { minAmount, maxAmount } = draft;
    if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxAmount'],
        message: TRANSACTION_MESSAGES.amountRangeInvalid,
      });
    }
  })
  .transform((draft) => ({
    period:
      draft.periodMode === 'month'
        ? monthPeriod(draft.month)
        : { start: draft.from, end: draft.to },
    accountIds: draft.accountIds,
    categoryIds: draft.categoryIds,
    tagIds: draft.tagIds,
    types: normalizeTypes(draft.types),
    minAmount: draft.minAmount,
    maxAmount: draft.maxAmount,
  }));

export type FiltersDraft = z.input<typeof filtersDraftSchema>;
