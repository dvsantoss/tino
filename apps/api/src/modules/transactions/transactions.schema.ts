import {
  ENTRY_TYPES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
} from '@repo/shared';
import { z } from 'zod';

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
