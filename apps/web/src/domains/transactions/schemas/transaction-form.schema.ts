import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
  toCents,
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

// Mesmas regras da API; a saída é o corpo que ela espera
export const transactionFormSchema = z.object({
  type: z.enum(ENTRY_TYPES, { error: TRANSACTION_MESSAGES.typeRequired }),
  amount,
  description: z
    .string()
    .trim()
    .max(TRANSACTION_DESCRIPTION_MAX_LENGTH, TRANSACTION_MESSAGES.descriptionTooLong)
    .transform((value) => value || undefined),
  date: z.string().refine(isIsoDate, TRANSACTION_MESSAGES.dateInvalid),
  accountId: z.string().min(1, TRANSACTION_MESSAGES.accountRequired),
  categoryId: z.string().min(1, TRANSACTION_MESSAGES.categoryRequired),
});

export type TransactionFormValues = z.input<typeof transactionFormSchema>;

export type TransactionFormField = keyof TransactionFormValues;

export type TransactionFormErrors = Partial<Record<TransactionFormField, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toTransactionFormErrors(
  error: z.ZodError<z.output<typeof transactionFormSchema>>,
): TransactionFormErrors {
  const { fieldErrors } = z.flattenError(error);
  return {
    type: fieldErrors.type?.[0],
    amount: fieldErrors.amount?.[0],
    description: fieldErrors.description?.[0],
    date: fieldErrors.date?.[0],
    accountId: fieldErrors.accountId?.[0],
    categoryId: fieldErrors.categoryId?.[0],
  };
}
