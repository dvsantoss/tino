import {
  ACCOUNT_MESSAGES,
  ACCOUNT_NAME_MAX_LENGTH,
  ACCOUNT_TYPES,
  MAX_INITIAL_BALANCE,
  toCents,
} from '@repo/shared';
import { z } from 'zod';

import { toStoredBalance } from '@/domains/accounts/utils/initial-balance';

// Texto em reais como digitado (no cartão, a dívida em positivo); vazio vale zero
const initialBalance = z.string().transform((text, ctx) => {
  const trimmed = text.trim();
  const cents = trimmed === '' ? 0 : toCents(trimmed);

  if (cents === null) {
    ctx.addIssue({ code: 'custom', message: ACCOUNT_MESSAGES.balanceInvalid });
    return z.NEVER;
  }
  if (Math.abs(cents) > MAX_INITIAL_BALANCE) {
    ctx.addIssue({ code: 'custom', message: ACCOUNT_MESSAGES.balanceTooLarge });
    return z.NEVER;
  }

  return cents;
});

// Mesmas regras da API; a saída é o corpo que ela espera
export const accountFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, ACCOUNT_MESSAGES.nameRequired)
      .max(ACCOUNT_NAME_MAX_LENGTH, ACCOUNT_MESSAGES.nameTooLong),
    type: z.enum(ACCOUNT_TYPES, { error: ACCOUNT_MESSAGES.typeRequired }),
    initialBalance,
  })
  .transform(({ name, type, initialBalance: cents }) => ({
    name,
    type,
    initialBalance: toStoredBalance(type, cents),
  }));

export type AccountFormValues = z.input<typeof accountFormSchema>;

export type AccountFormField = keyof AccountFormValues;

export type AccountFormErrors = Partial<Record<AccountFormField, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toAccountFormErrors(
  error: z.ZodError<z.output<typeof accountFormSchema>>,
): AccountFormErrors {
  const { fieldErrors } = z.flattenError(error);
  return {
    name: fieldErrors.name?.[0],
    type: fieldErrors.type?.[0],
    initialBalance: fieldErrors.initialBalance?.[0],
  };
}
