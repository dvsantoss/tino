import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
} from '@repo/shared';
import { z } from 'zod';

import { offsetSchema } from '@shared/pagination/pagination.js';

const type = z.enum(ENTRY_TYPES, { error: TRANSACTION_MESSAGES.typeRequired });

// Centavos positivos: o sinal vem do tipo e é aplicado no service
const amount = z
  .number({
    error: (issue) =>
      issue.input === undefined
        ? TRANSACTION_MESSAGES.amountRequired
        : TRANSACTION_MESSAGES.amountInvalid,
  })
  .int(TRANSACTION_MESSAGES.amountInvalid)
  .min(1, TRANSACTION_MESSAGES.amountRequired)
  .max(MAX_TRANSACTION_AMOUNT, TRANSACTION_MESSAGES.amountTooLarge);

const date = z
  .string({ error: TRANSACTION_MESSAGES.dateInvalid })
  .refine(isIsoDate, TRANSACTION_MESSAGES.dateInvalid);

// Vazia vira ausente: o service grava o nome da categoria no lugar
const description = z
  .string()
  .trim()
  .max(TRANSACTION_DESCRIPTION_MAX_LENGTH, TRANSACTION_MESSAGES.descriptionTooLong)
  .optional()
  .transform((value) => value || undefined);

export const createTransactionSchema = z.object({
  type,
  amount,
  date,
  description,
  accountId: z.uuid(TRANSACTION_MESSAGES.accountRequired),
  categoryId: z.uuid(TRANSACTION_MESSAGES.categoryRequired),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

const periodDate = z
  .string({ error: TRANSACTION_MESSAGES.periodInvalid })
  .refine(isIsoDate, TRANSACTION_MESSAGES.periodInvalid);

// Intervalo fechado de dias; 'YYYY-MM-DD' compara certo como texto
const period = { from: periodDate, to: periodDate };
const isOrdered = ({ from, to }: { from: string; to: string }) => from <= to;

export const periodSchema = z.object(period).refine(isOrdered, TRANSACTION_MESSAGES.periodInvalid);

export const listTransactionsSchema = z
  .object({ ...period, offset: offsetSchema })
  .refine(isOrdered, TRANSACTION_MESSAGES.periodInvalid);

export type PeriodInput = z.infer<typeof periodSchema>;

export type ListTransactionsInput = z.infer<typeof listTransactionsSchema>;
