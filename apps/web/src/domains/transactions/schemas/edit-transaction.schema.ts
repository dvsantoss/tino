import { TRANSACTION_MESSAGES, TRANSACTION_NOTE_MAX_LENGTH } from '@repo/shared';
import { z } from 'zod';

import { transactionFormSchema } from '@/domains/transactions/schemas/transaction-form.schema';

// O formulário do lançamento com a nota; vazia vira "sem nota", como na API
export const editTransactionSchema = transactionFormSchema.extend({
  note: z
    .string()
    .trim()
    .max(TRANSACTION_NOTE_MAX_LENGTH, TRANSACTION_MESSAGES.noteTooLong)
    .transform((value) => value || null),
});

export type EditTransactionValues = z.input<typeof editTransactionSchema>;

export type EditTransactionErrors = Partial<Record<keyof EditTransactionValues, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toEditTransactionErrors(
  error: z.ZodError<z.output<typeof editTransactionSchema>>,
): EditTransactionErrors {
  const { fieldErrors } = z.flattenError(error);
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
  );
}
