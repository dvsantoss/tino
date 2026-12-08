import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
  TRANSACTION_NOTE_MAX_LENGTH,
  TRANSACTION_SEARCH_MAX_LENGTH,
  TRANSACTION_TYPES,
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

// Ausente, nula, vazia ou só com espaços: sem nota
const note = z
  .string(TRANSACTION_MESSAGES.noteTooLong)
  .trim()
  .max(TRANSACTION_NOTE_MAX_LENGTH, TRANSACTION_MESSAGES.noteTooLong)
  .nullish()
  .transform((value) => value || null);

// O formulário manda tudo: as regras se cruzam (categoria do tipo, sinal pelo tipo)
export const updateTransactionSchema = createTransactionSchema.extend({ note });

export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export const transactionParamsSchema = z.object({
  id: z.uuid(TRANSACTION_MESSAGES.transactionNotFound),
});

export type TransactionParams = z.infer<typeof transactionParamsSchema>;

const periodDate = z
  .string({ error: TRANSACTION_MESSAGES.periodInvalid })
  .refine(isIsoDate, TRANSACTION_MESSAGES.periodInvalid);

// Intervalo fechado de dias; 'YYYY-MM-DD' compara certo como texto
const period = { from: periodDate, to: periodDate };
const isOrdered = ({ from, to }: { from: string; to: string }) => from <= to;

export const periodSchema = z.object(period).refine(isOrdered, TRANSACTION_MESSAGES.periodInvalid);

const { filtersInvalid, amountRangeInvalid, periodInvalid } = TRANSACTION_MESSAGES;

// Lista separada por vírgula na query ("a,b"), sem repetidos; vazia é o mesmo que ausente
function commaList<T extends z.ZodType<unknown, string>>(item: T) {
  return z
    .string(filtersInvalid)
    .transform((text) => [...new Set(text.split(',').map((part) => part.trim()))].filter(Boolean))
    .pipe(z.array(item))
    .optional()
    .transform((list) => (list?.length ? list : undefined));
}

// Centavos sem sinal, vindos da query como texto
const amountBound = z.coerce
  .number(filtersInvalid)
  .int(filtersInvalid)
  .min(0, filtersInvalid)
  .max(MAX_TRANSACTION_AMOUNT, filtersInvalid)
  .optional();

const filters = {
  ...period,
  q: z
    .string(filtersInvalid)
    .trim()
    .max(TRANSACTION_SEARCH_MAX_LENGTH, filtersInvalid)
    .optional()
    .transform((value) => value || undefined),
  accounts: commaList(z.uuid(filtersInvalid)),
  categories: commaList(z.uuid(filtersInvalid)),
  types: commaList(z.enum(TRANSACTION_TYPES, filtersInvalid)),
  min: amountBound,
  max: amountBound,
};

type FilterBounds = { from: string; to: string; min?: number; max?: number };

const isAmountOrdered = ({ min, max }: FilterBounds) =>
  min === undefined || max === undefined || min <= max;

export const statementFiltersSchema = z
  .object(filters)
  .refine(isOrdered, periodInvalid)
  .refine(isAmountOrdered, amountRangeInvalid);

export const listTransactionsSchema = z
  .object({ ...filters, offset: offsetSchema })
  .refine(isOrdered, periodInvalid)
  .refine(isAmountOrdered, amountRangeInvalid);

export type PeriodInput = z.infer<typeof periodSchema>;

export type StatementFiltersInput = z.infer<typeof statementFiltersSchema>;

export type ListTransactionsInput = z.infer<typeof listTransactionsSchema>;
