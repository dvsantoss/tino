import { BUDGET_MESSAGES, MAX_BUDGET_AMOUNT, toCents } from '@repo/shared';
import { z } from 'zod';

import type { BudgetItem } from '@/domains/budgets/services/budgets';

// Texto em reais; vazio = sem orçamento. Mesmas regras e mensagens da API
const amount = z
  .string()
  .trim()
  .transform((text, context) => {
    if (!text) return null;
    const cents = toCents(text);
    const message =
      cents === null
        ? BUDGET_MESSAGES.amountInvalid
        : cents < 1
          ? BUDGET_MESSAGES.amountRequired
          : cents > MAX_BUDGET_AMOUNT
            ? BUDGET_MESSAGES.amountTooLarge
            : null;
    if (message) {
      context.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return cents;
  });

// Um campo por categoria, pelo id dela
export const budgetFormSchema = z.record(z.string(), amount);

export type BudgetFormValues = z.input<typeof budgetFormSchema>;

export type BudgetFormErrors = Record<string, string>;

export function toBudgetFormErrors(error: z.ZodError): BudgetFormErrors {
  const errors: BudgetFormErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    errors[key] ??= issue.message;
  }
  return errors;
}

export function toBudgetItems(parsed: Record<string, number | null>): BudgetItem[] {
  return Object.entries(parsed).flatMap(([categoryId, cents]) =>
    cents === null ? [] : [{ categoryId, amount: cents }],
  );
}
