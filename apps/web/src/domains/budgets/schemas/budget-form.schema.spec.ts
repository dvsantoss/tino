import { BUDGET_MESSAGES, MAX_BUDGET_AMOUNT, formatBRL } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  budgetFormSchema,
  toBudgetFormErrors,
  toBudgetItems,
} from '@/domains/budgets/schemas/budget-form.schema';

describe('budgetFormSchema', () => {
  it('converte reais em centavos e trata vazio como sem orçamento', () => {
    const parsed = budgetFormSchema.parse({ food: '900', home: ' 1.700,50 ', leisure: '  ' });

    expect(parsed).toEqual({ food: 90000, home: 170050, leisure: null });
    expect(toBudgetItems(parsed)).toEqual([
      { categoryId: 'food', amount: 90000 },
      { categoryId: 'home', amount: 170050 },
    ]);
  });

  it.each([
    ['0', BUDGET_MESSAGES.amountRequired],
    ['0,00', BUDGET_MESSAGES.amountRequired],
    ['-10', BUDGET_MESSAGES.amountRequired],
    ['dez', BUDGET_MESSAGES.amountInvalid],
    [formatBRL(MAX_BUDGET_AMOUNT + 1), BUDGET_MESSAGES.amountTooLarge],
  ])('recusa "%s" com a mensagem da API', (text, message) => {
    const result = budgetFormSchema.safeParse({ food: '900', home: text });

    expect(result.success).toBe(false);
    expect(toBudgetFormErrors(result.error!)).toEqual({ home: message });
  });
});
