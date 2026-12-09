import { TRANSACTION_MESSAGES, TRANSACTION_NOTE_MAX_LENGTH } from '@repo/shared';
import { z } from 'zod';

import {
  entryFormFields,
  transferFormFields,
  TYPE_ERROR,
  withDistinctAccounts,
  type TransactionFormValues,
} from '@/domains/transactions/schemas/transaction-form.schema';

// Vazia vira "sem nota", como na API
const note = z
  .string()
  .trim()
  .max(TRANSACTION_NOTE_MAX_LENGTH, TRANSACTION_MESSAGES.noteTooLong)
  .transform((value) => value || null);

// O formulário do lançamento com a nota, nos dois tipos
export const editTransactionSchema = z.discriminatedUnion(
  'type',
  [
    z.object({ ...entryFormFields, note }),
    withDistinctAccounts(z.object({ ...transferFormFields, note })),
  ],
  TYPE_ERROR,
);

export type EditTransactionValues = TransactionFormValues & { note: string };

export type EditTransactionErrors = Partial<Record<keyof EditTransactionValues, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toEditTransactionErrors(error: z.ZodError): EditTransactionErrors {
  const { fieldErrors } = z.flattenError(error) as {
    fieldErrors: Record<string, string[] | undefined>;
  };
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
  );
}
