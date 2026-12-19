import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TAGS_PER_TRANSACTION,
  MAX_TRANSACTION_AMOUNT,
  normalizeTagName,
  TAG_MESSAGES,
  tagKey,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
  TRANSACTION_NOTE_MAX_LENGTH,
  TRANSACTION_SEARCH_MAX_LENGTH,
  TRANSACTION_TYPES,
} from '@repo/shared';
import { z } from 'zod';

import { offsetSchema } from '@shared/pagination/pagination.js';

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

// Vazia vira ausente: o service grava a descrição padrão no lugar
const description = z
  .string()
  .trim()
  .max(TRANSACTION_DESCRIPTION_MAX_LENGTH, TRANSACTION_MESSAGES.descriptionTooLong)
  .optional()
  .transform((value) => value || undefined);

// Ausente, nula, vazia ou só com espaços: sem nota
const note = z
  .string(TRANSACTION_MESSAGES.noteTooLong)
  .trim()
  .max(TRANSACTION_NOTE_MAX_LENGTH, TRANSACTION_MESSAGES.noteTooLong)
  .nullish()
  .transform((value) => value || null);

const tagName = z.string(TAG_MESSAGES.nameInvalid).transform((value, context) => {
  const name = normalizeTagName(value);
  if (name !== null) return name;
  context.addIssue({ code: 'custom', message: TAG_MESSAGES.nameInvalid });
  return z.NEVER;
});

// Por nome: a API cria as que faltam; a mesma tag com outra grafia vale uma vez só
export const tags = z
  .array(tagName, TAG_MESSAGES.nameInvalid)
  .optional()
  .transform((names = []) =>
    names.filter(
      (name, index) => names.findIndex((other) => tagKey(other) === tagKey(name)) === index,
    ),
  )
  .refine((names) => names.length <= MAX_TAGS_PER_TRANSACTION, TAG_MESSAGES.tooMany);

const entryFields = {
  type: z.enum(ENTRY_TYPES),
  amount,
  date,
  description,
  accountId: z.uuid(TRANSACTION_MESSAGES.accountRequired),
  categoryId: z.uuid(TRANSACTION_MESSAGES.categoryRequired),
  tags,
};

// accountId é a origem, como a conta da linha no extrato
const transferFields = {
  type: z.literal('TRANSFER'),
  amount,
  date,
  description,
  accountId: z.uuid(TRANSACTION_MESSAGES.fromAccountRequired),
  toAccountId: z.uuid(TRANSACTION_MESSAGES.toAccountRequired),
  tags,
};

function withDistinctAccounts<T extends z.ZodObject<typeof transferFields>>(schema: T) {
  return schema.refine((transfer) => transfer.accountId !== transfer.toAccountId, {
    path: ['toAccountId'],
    message: TRANSACTION_MESSAGES.sameAccount,
  });
}

// O type escolhe as regras; ausente ou desconhecido cai na mensagem do tipo
const typeError = { error: TRANSACTION_MESSAGES.typeRequired };

export const createTransactionSchema = z.discriminatedUnion(
  'type',
  [z.object(entryFields), withDistinctAccounts(z.object(transferFields))],
  typeError,
);

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

export type CreateEntryInput = Extract<CreateTransactionInput, { type: 'EXPENSE' | 'INCOME' }>;

export type CreateTransferInput = Extract<CreateTransactionInput, { type: 'TRANSFER' }>;

// O formulário manda tudo: as regras se cruzam (categoria do tipo, sinal pelo tipo)
export const updateTransactionSchema = z.discriminatedUnion(
  'type',
  [z.object({ ...entryFields, note }), withDistinctAccounts(z.object({ ...transferFields, note }))],
  typeError,
);

export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export type UpdateEntryInput = Extract<UpdateTransactionInput, { type: 'EXPENSE' | 'INCOME' }>;

export type UpdateTransferInput = Extract<UpdateTransactionInput, { type: 'TRANSFER' }>;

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
  tags: commaList(z.uuid(filtersInvalid)),
  types: commaList(z.enum(TRANSACTION_TYPES, filtersInvalid)),
  importBatch: z.uuid(filtersInvalid).optional(),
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
