import { TRANSACTION_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import { createTransactionSchema } from '@modules/transactions/transactions.schema.js';

const ACCOUNT_ID = '0192f2c0-0000-7000-8000-000000000001';
const CATEGORY_ID = '0192f2c0-0000-7000-8000-000000000002';
const VALID = {
  type: 'EXPENSE',
  amount: 76000,
  date: '2026-11-21',
  description: 'Ingresso festival',
  accountId: ACCOUNT_ID,
  categoryId: CATEGORY_ID,
};

function errorOf(schema: ZodType, input: unknown): string | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe('createTransactionSchema', () => {
  it('aceita despesa e receita com valor positivo e tira os espaços da descrição', () => {
    expect(createTransactionSchema.parse({ ...VALID, description: '  Mercado ' })).toEqual({
      ...VALID,
      description: 'Mercado',
    });
    expect(createTransactionSchema.parse({ ...VALID, type: 'INCOME' }).type).toBe('INCOME');
  });

  it('trata descrição ausente, vazia ou só com espaços como ausente', () => {
    const withoutDescription = { ...VALID, description: undefined };
    expect(createTransactionSchema.parse(withoutDescription).description).toBeUndefined();
    expect(
      createTransactionSchema.parse({ ...VALID, description: '' }).description,
    ).toBeUndefined();
    expect(
      createTransactionSchema.parse({ ...VALID, description: '   ' }).description,
    ).toBeUndefined();
  });

  it('descarta campos extras', () => {
    expect(createTransactionSchema.parse({ ...VALID, userId: 'x', note: 'y' })).toEqual(VALID);
  });

  it('recusa transferência e tipo desconhecido', () => {
    expect(errorOf(createTransactionSchema, { ...VALID, type: 'TRANSFER' })).toBe(
      TRANSACTION_MESSAGES.typeRequired,
    );
    expect(errorOf(createTransactionSchema, { ...VALID, type: undefined })).toBe(
      TRANSACTION_MESSAGES.typeRequired,
    );
  });

  it.each([
    [undefined, TRANSACTION_MESSAGES.amountRequired],
    [0, TRANSACTION_MESSAGES.amountRequired],
    [-100, TRANSACTION_MESSAGES.amountRequired],
    [10.5, TRANSACTION_MESSAGES.amountInvalid],
    ['760', TRANSACTION_MESSAGES.amountInvalid],
    [1_000_000_001, TRANSACTION_MESSAGES.amountTooLarge],
  ])('recusa o valor %s', (amount, message) => {
    expect(errorOf(createTransactionSchema, { ...VALID, amount })).toBe(message);
  });

  it('aceita o valor no teto', () => {
    expect(createTransactionSchema.parse({ ...VALID, amount: 1_000_000_000 }).amount).toBe(
      1_000_000_000,
    );
  });

  it.each([undefined, '2026-02-30', '21/11/2026', '2026-11-21T10:00:00Z', ''])(
    'recusa a data %s',
    (date) => {
      expect(errorOf(createTransactionSchema, { ...VALID, date })).toBe(
        TRANSACTION_MESSAGES.dateInvalid,
      );
    },
  );

  it('aceita data futura', () => {
    expect(createTransactionSchema.parse({ ...VALID, date: '2030-01-15' }).date).toBe('2030-01-15');
  });

  it('recusa descrição longa', () => {
    expect(errorOf(createTransactionSchema, { ...VALID, description: 'a'.repeat(81) })).toBe(
      TRANSACTION_MESSAGES.descriptionTooLong,
    );
  });

  it('recusa conta e categoria ausentes ou malformadas', () => {
    expect(errorOf(createTransactionSchema, { ...VALID, accountId: undefined })).toBe(
      TRANSACTION_MESSAGES.accountRequired,
    );
    expect(errorOf(createTransactionSchema, { ...VALID, accountId: 'abc' })).toBe(
      TRANSACTION_MESSAGES.accountRequired,
    );
    expect(errorOf(createTransactionSchema, { ...VALID, categoryId: '' })).toBe(
      TRANSACTION_MESSAGES.categoryRequired,
    );
  });
});
