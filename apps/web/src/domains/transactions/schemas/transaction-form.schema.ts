import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
  toCents,
  type TransactionType,
} from '@repo/shared';
import { z } from 'zod';

// Texto em reais como digitado; vazio, zero ou negativo pedem um valor maior que zero
const amount = z.string().transform((text, ctx) => {
  const trimmed = text.trim();
  const cents = trimmed === '' ? 0 : toCents(trimmed);

  if (cents === null) {
    ctx.addIssue({ code: 'custom', message: TRANSACTION_MESSAGES.amountInvalid });
    return z.NEVER;
  }
  if (cents <= 0) {
    ctx.addIssue({ code: 'custom', message: TRANSACTION_MESSAGES.amountRequired });
    return z.NEVER;
  }
  if (cents > MAX_TRANSACTION_AMOUNT) {
    ctx.addIssue({ code: 'custom', message: TRANSACTION_MESSAGES.amountTooLarge });
    return z.NEVER;
  }

  return cents;
});

const description = z
  .string()
  .trim()
  .max(TRANSACTION_DESCRIPTION_MAX_LENGTH, TRANSACTION_MESSAGES.descriptionTooLong)
  .transform((value) => value || undefined);

const date = z.string().refine(isIsoDate, TRANSACTION_MESSAGES.dateInvalid);

export const entryFormFields = {
  type: z.enum(ENTRY_TYPES),
  amount,
  description,
  date,
  accountId: z.string().min(1, TRANSACTION_MESSAGES.accountRequired),
  categoryId: z.string().min(1, TRANSACTION_MESSAGES.categoryRequired),
  // Já normalizadas pelo campo de tags
  tags: z.array(z.string()),
};

// accountId é a origem
export const transferFormFields = {
  type: z.literal('TRANSFER'),
  amount,
  description,
  date,
  accountId: z.string().min(1, TRANSACTION_MESSAGES.fromAccountRequired),
  toAccountId: z.string().min(1, TRANSACTION_MESSAGES.toAccountRequired),
  tags: z.array(z.string()),
};

// O destino só é comparado depois de escolhido: vazio já tem a própria mensagem
export function withDistinctAccounts<T extends z.ZodObject<typeof transferFormFields>>(schema: T) {
  return schema.refine(
    (transfer) => !transfer.toAccountId || transfer.accountId !== transfer.toAccountId,
    { path: ['toAccountId'], message: TRANSACTION_MESSAGES.sameAccount },
  );
}

export const TYPE_ERROR = { error: TRANSACTION_MESSAGES.typeRequired };

// Mesmas regras da API; o campo que não vale para o tipo é descartado e a saída é o corpo que ela espera
export const transactionFormSchema = z.discriminatedUnion(
  'type',
  [z.object(entryFormFields), withDistinctAccounts(z.object(transferFormFields))],
  TYPE_ERROR,
);

// Um objeto só para os dois tipos: trocar de tipo não perde o que já foi digitado
export type TransactionFormValues = {
  type: TransactionType;
  amount: string;
  description: string;
  date: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  tags: string[];
};

export type TransactionFormField = keyof TransactionFormValues;

export type TransactionFormErrors = Partial<Record<TransactionFormField, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toTransactionFormErrors(error: z.ZodError): TransactionFormErrors {
  const { fieldErrors } = z.flattenError(error) as {
    fieldErrors: Partial<Record<TransactionFormField, string[]>>;
  };
  return {
    type: fieldErrors.type?.[0],
    amount: fieldErrors.amount?.[0],
    description: fieldErrors.description?.[0],
    date: fieldErrors.date?.[0],
    accountId: fieldErrors.accountId?.[0],
    toAccountId: fieldErrors.toAccountId?.[0],
    categoryId: fieldErrors.categoryId?.[0],
    tags: fieldErrors.tags?.[0],
  };
}
