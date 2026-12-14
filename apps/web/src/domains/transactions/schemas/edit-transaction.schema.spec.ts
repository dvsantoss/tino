import { TRANSACTION_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  editTransactionSchema,
  toEditTransactionErrors,
  type EditTransactionValues,
} from '@/domains/transactions/schemas/edit-transaction.schema';

const VALID: EditTransactionValues = {
  type: 'EXPENSE',
  amount: '380,00',
  description: 'Ingresso festival',
  date: '2026-11-21',
  accountId: 'conta',
  toAccountId: '',
  categoryId: 'categoria',
  tags: [],
  note: '  Com a galera  ',
};

describe('editTransactionSchema', () => {
  it('sai no formato da API, com a nota sem espaços nas pontas', () => {
    expect(editTransactionSchema.parse(VALID)).toEqual({
      type: 'EXPENSE',
      amount: 38000,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'conta',
      categoryId: 'categoria',
      tags: [],
      note: 'Com a galera',
    });
  });

  it('trata nota vazia ou só com espaços como sem nota', () => {
    expect(editTransactionSchema.parse({ ...VALID, note: '' }).note).toBeNull();
    expect(editTransactionSchema.parse({ ...VALID, note: '   ' }).note).toBeNull();
  });

  it('mostra a mensagem de cada campo inválido', () => {
    const result = editTransactionSchema.safeParse({
      ...VALID,
      amount: '0',
      note: 'a'.repeat(501),
    });

    expect(result.success).toBe(false);
    expect(toEditTransactionErrors(result.error!)).toEqual({
      amount: TRANSACTION_MESSAGES.amountRequired,
      note: TRANSACTION_MESSAGES.noteTooLong,
    });
  });
});

describe('editTransactionSchema na transferência', () => {
  it('sai no corpo da transferência com a nota e recusa a mesma conta', () => {
    const transfer: EditTransactionValues = {
      ...VALID,
      type: 'TRANSFER',
      categoryId: '',
      toAccountId: 'reserva',
    };

    expect(editTransactionSchema.parse(transfer)).toEqual({
      type: 'TRANSFER',
      amount: 38000,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'conta',
      toAccountId: 'reserva',
      tags: [],
      note: 'Com a galera',
    });

    const same = editTransactionSchema.safeParse({ ...transfer, toAccountId: 'conta' });
    expect(toEditTransactionErrors(same.error!)).toEqual({
      toAccountId: TRANSACTION_MESSAGES.sameAccount,
    });
  });
});
