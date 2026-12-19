import { IMPORT_MESSAGES, MAX_TRANSACTION_AMOUNT } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { checkDuplicatesSchema, createImportSchema } from '@modules/imports/imports.schema.js';

const ACCOUNT = '019b0000-0000-7000-8000-000000000001';
const CATEGORY = '019b0000-0000-7000-8000-000000000002';

const row = {
  line: 2,
  date: '2026-11-10',
  amount: -6860,
  description: 'Mercado',
  categoryId: CATEGORY,
  note: null,
};

function body(rows: unknown[]) {
  return { accountId: ACCOUNT, fileName: 'extrato.csv', keepBalance: true, tags: [], rows };
}

function messageOf(rows: unknown[]) {
  const result = createImportSchema.safeParse(body(rows));
  return result.success ? null : result.error.issues[0]?.message;
}

describe('createImportSchema', () => {
  it('aceita receita e despesa com sinal e limpa a nota vazia', () => {
    const result = createImportSchema.parse(
      body([row, { ...row, line: 3, amount: 500000, note: '  ' }]),
    );
    expect(result.rows.map((item) => [item.amount, item.note])).toEqual([
      [-6860, null],
      [500000, null],
    ]);
  });

  it.each([
    ['valor zero', { amount: 0 }, IMPORT_MESSAGES.amountZero],
    [
      'valor acima do máximo',
      { amount: -(MAX_TRANSACTION_AMOUNT + 1) },
      IMPORT_MESSAGES.amountTooLarge,
    ],
    ['valor quebrado', { amount: 10.5 }, IMPORT_MESSAGES.amountInvalid],
    ['data inexistente', { date: '2026-02-30' }, IMPORT_MESSAGES.dateInvalid],
    ['descrição vazia', { description: '   ' }, IMPORT_MESSAGES.descriptionRequired],
    [
      'descrição com 81 caracteres',
      { description: 'a'.repeat(81) },
      IMPORT_MESSAGES.descriptionTooLong,
    ],
    ['nota com 501 caracteres', { note: 'a'.repeat(501) }, IMPORT_MESSAGES.noteTooLong],
    ['sem categoria', { categoryId: undefined }, IMPORT_MESSAGES.categoryRequired],
  ])('recusa %s com o número da linha do arquivo', (_, change, message) => {
    expect(messageOf([row, { ...row, line: 12, ...change }])).toBe(
      IMPORT_MESSAGES.rowError(12, message),
    );
  });

  it('aceita 80 caracteres na descrição e 500 na nota', () => {
    expect(messageOf([{ ...row, description: 'a'.repeat(80), note: 'a'.repeat(500) }])).toBeNull();
  });

  it('sem número de linha válido, usa a posição', () => {
    expect(messageOf([row, { ...row, line: 'x', amount: 0 }])).toBe(
      IMPORT_MESSAGES.rowError(2, IMPORT_MESSAGES.amountZero),
    );
  });

  it('recusa nenhuma linha e mais de 1.000', () => {
    expect(messageOf([])).toBe(IMPORT_MESSAGES.rowsRequired);
    expect(
      messageOf(Array.from({ length: 1001 }, (_, index) => ({ ...row, line: index + 2 }))),
    ).toBe(IMPORT_MESSAGES.rowsTooMany);
  });

  it('recusa o arquivo sem nome', () => {
    const result = createImportSchema.safeParse({ ...body([row]), fileName: ' ' });
    expect(result.error?.issues[0]?.message).toBe(IMPORT_MESSAGES.fileNameRequired);
  });
});

describe('checkDuplicatesSchema', () => {
  it('aceita linhas com data, valor e descrição', () => {
    const result = checkDuplicatesSchema.parse({
      accountId: ACCOUNT,
      rows: [{ date: '2026-11-10', amount: -100, description: 'Feira' }],
    });
    expect(result.rows).toHaveLength(1);
  });
});
