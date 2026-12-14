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
  toAccountId: '',
  categoryId: 'shows',
  tags: [],
};

function errorsOf(values: Partial<TransactionFormValues>) {
  const result = transactionFormSchema.safeParse({ ...VALID, ...values });
  return result.success ? {} : toTransactionFormErrors(result.error);
}

describe('transactionFormSchema', () => {
  it('converte o valor para centavos positivos e limpa a descrição', () => {
    expect(transactionFormSchema.parse(VALID)).toEqual({
      type: 'EXPENSE',
      amount: 76000,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'checking',
      categoryId: 'shows',
      tags: [],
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

describe('transactionFormSchema na transferência', () => {
  const TRANSFER: TransactionFormValues = {
    ...VALID,
    type: 'TRANSFER',
    amount: '1.500,00',
    accountId: 'checking',
    toAccountId: 'reserve',
  };

  it('sai no corpo da transferência, sem a categoria', () => {
    expect(transactionFormSchema.parse(TRANSFER)).toEqual({
      type: 'TRANSFER',
      amount: 150000,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'checking',
      toAccountId: 'reserve',
      tags: [],
    });
  });

  it('pede origem e destino e recusa a mesma conta no campo do destino', () => {
    expect(errorsOf({ ...TRANSFER, accountId: '' }).accountId).toBe(
      TRANSACTION_MESSAGES.fromAccountRequired,
    );
    expect(errorsOf({ ...TRANSFER, toAccountId: '' }).toAccountId).toBe(
      TRANSACTION_MESSAGES.toAccountRequired,
    );
    expect(errorsOf({ ...TRANSFER, toAccountId: 'checking' }).toAccountId).toBe(
      TRANSACTION_MESSAGES.sameAccount,
    );
  });

  it('não pede categoria', () => {
    expect(errorsOf({ ...TRANSFER, categoryId: '' })).toEqual({});
  });
});
