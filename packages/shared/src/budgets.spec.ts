import { describe, expect, it } from 'vitest';

import { BUDGET_COPY_MONTHS, BUDGET_MESSAGES, MAX_BUDGET_AMOUNT } from './budgets.ts';
import { MAX_TRANSACTION_AMOUNT, TRANSACTION_MESSAGES } from './transactions.ts';

describe('constantes de orçamento', () => {
  it('usa o mesmo teto e as mesmas mensagens de valor da transação', () => {
    expect(MAX_BUDGET_AMOUNT).toBe(MAX_TRANSACTION_AMOUNT);
    expect(BUDGET_MESSAGES.amountRequired).toBe(TRANSACTION_MESSAGES.amountRequired);
    expect(BUDGET_MESSAGES.amountTooLarge).toBe(TRANSACTION_MESSAGES.amountTooLarge);
  });

  it('copia para até 12 meses, como a grade do modal', () => {
    expect(BUDGET_COPY_MONTHS).toBe(12);
    expect(BUDGET_MESSAGES.monthCountInvalid).toContain('12');
  });
});
