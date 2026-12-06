import {
  ACCOUNT_MESSAGES,
  ACCOUNT_NAME_MAX_LENGTH,
  ACCOUNT_TYPES,
  MAX_INITIAL_BALANCE,
} from '@repo/shared';
import { z } from 'zod';

const name = z
  .string({ error: ACCOUNT_MESSAGES.nameRequired })
  .trim()
  .min(1, ACCOUNT_MESSAGES.nameRequired)
  .max(ACCOUNT_NAME_MAX_LENGTH, ACCOUNT_MESSAGES.nameTooLong);

const type = z.enum(ACCOUNT_TYPES, { error: ACCOUNT_MESSAGES.typeRequired });

// Centavos com sinal: no cartão, dívida é negativa
const initialBalance = z
  .number({ error: ACCOUNT_MESSAGES.balanceInvalid })
  .int(ACCOUNT_MESSAGES.balanceInvalid)
  .min(-MAX_INITIAL_BALANCE, ACCOUNT_MESSAGES.balanceTooLarge)
  .max(MAX_INITIAL_BALANCE, ACCOUNT_MESSAGES.balanceTooLarge);

export const createAccountSchema = z.object({
  name,
  type,
  initialBalance: initialBalance.default(0),
});

export const updateAccountSchema = z
  .object({ name, type, initialBalance, archived: z.boolean() })
  .partial()
  .refine((input) => Object.keys(input).length > 0, 'Informe ao menos um campo para alterar.');

export const accountParamsSchema = z.object({
  id: z.uuid(ACCOUNT_MESSAGES.notFound),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type AccountParams = z.infer<typeof accountParamsSchema>;
