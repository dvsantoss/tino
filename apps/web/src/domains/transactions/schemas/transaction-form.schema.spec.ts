import { TRANSACTION_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  toTransactionFormErrors,
  transactionFormSchema,
  type TransactionFormValues,
} from '@/domains/transactions/schemas/transaction-form.schema';

const VALID: TransactionFormValues = {
  type: 'EXPENSE',
  amount: '760,00',
  description: ' Ingresso festival ',
  date: '2026-11-21',
  accountId: 'checking',
  categoryId: 'shows',
};

function errorsOf(values: Partial<TransactionFormValues>) {
  const result = transactionFormSchema.safeParse({ ...VALID, ...values });
  return result.success ? {} : toTransactionFormErrors(result.error);
}

describe('transactionFormSchema', () => {
  it('converte o valor para centavos positivos e limpa a descrição', () => {
    expect(transactionFormSchema.parse(VALID)).toEqual({
      ...VALID,
      amount: 76000,
      description: 'Ingresso festival',
    });
  });

  it('manda descrição vazia como ausente', () => {
    expect(
      transactionFormSchema.parse({ ...VALID, description: '  ' }).description,
    ).toBeUndefined();
  });

  it.each([
    ['', TRANSACTION_MESSAGES.amountRequired],
    ['0', TRANSACTION_MESSAGES.amountRequired],
    ['0,00', TRANSACTION_MESSAGES.amountRequired],
    ['-5', TRANSACTION_MESSAGES.amountRequired],
    ['abc', TRANSACTION_MESSAGES.amountInvalid],
    ['10.000.000,01', TRANSACTION_MESSAGES.amountTooLarge],
  ])('recusa o valor "%s" com a mensagem da API', (amount, message) => {
    expect(errorsOf({ amount }).amount).toBe(message);
  });

  it('recusa data inválida, conta e categoria vazias e descrição longa', () => {
    expect(errorsOf({ date: '2026-02-30' }).date).toBe(TRANSACTION_MESSAGES.dateInvalid);
    expect(errorsOf({ accountId: '' }).accountId).toBe(TRANSACTION_MESSAGES.accountRequired);
    expect(errorsOf({ categoryId: '' }).categoryId).toBe(TRANSACTION_MESSAGES.categoryRequired);
    expect(errorsOf({ description: 'a'.repeat(81) }).description).toBe(
      TRANSACTION_MESSAGES.descriptionTooLong,
    );
  });
});
