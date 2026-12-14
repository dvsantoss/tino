import { TAG_MESSAGES, TRANSACTION_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  createTransactionSchema,
  listTransactionsSchema,
  periodSchema,
  statementFiltersSchema,
  transactionParamsSchema,
  updateTransactionSchema,
} from '@modules/transactions/transactions.schema.js';
import { PAGINATION_MESSAGES } from '@shared/pagination/pagination.js';

const ACCOUNT_ID = '0192f2c0-0000-7000-8000-000000000001';
const CATEGORY_ID = '0192f2c0-0000-7000-8000-000000000002';
const TO_ACCOUNT_ID = '0192f2c0-0000-7000-8000-000000000003';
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
      tags: [],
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
    expect(createTransactionSchema.parse({ ...VALID, userId: 'x', note: 'y' })).toEqual({
      ...VALID,
      tags: [],
    });
  });

  it('recusa tipo ausente ou desconhecido', () => {
    expect(errorOf(createTransactionSchema, { ...VALID, type: undefined })).toBe(
      TRANSACTION_MESSAGES.typeRequired,
    );
    expect(errorOf(createTransactionSchema, { ...VALID, type: 'LOAN' })).toBe(
      TRANSACTION_MESSAGES.typeRequired,
    );
  });

  it('descarta o destino de uma receita ou despesa', () => {
    expect(createTransactionSchema.parse({ ...VALID, toAccountId: TO_ACCOUNT_ID })).toEqual({
      ...VALID,
      tags: [],
    });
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

describe('createTransactionSchema na transferência', () => {
  const TRANSFER = {
    type: 'TRANSFER',
    amount: 50000,
    date: '2026-11-21',
    accountId: ACCOUNT_ID,
    toAccountId: TO_ACCOUNT_ID,
  };

  it('aceita origem e destino e descarta a categoria', () => {
    expect(createTransactionSchema.parse({ ...TRANSFER, categoryId: CATEGORY_ID })).toEqual({
      ...TRANSFER,
      description: undefined,
      tags: [],
    });
  });

  it('recusa origem e destino ausentes ou malformados', () => {
    expect(errorOf(createTransactionSchema, { ...TRANSFER, accountId: undefined })).toBe(
      TRANSACTION_MESSAGES.fromAccountRequired,
    );
    expect(errorOf(createTransactionSchema, { ...TRANSFER, toAccountId: 'abc' })).toBe(
      TRANSACTION_MESSAGES.toAccountRequired,
    );
  });

  it('recusa a mesma conta na origem e no destino, no campo do destino', () => {
    const result = createTransactionSchema.safeParse({ ...TRANSFER, toAccountId: ACCOUNT_ID });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['toAccountId'], message: TRANSACTION_MESSAGES.sameAccount }),
    ]);
  });

  it('valida valor, data e descrição como na receita e na despesa', () => {
    expect(errorOf(createTransactionSchema, { ...TRANSFER, amount: 0 })).toBe(
      TRANSACTION_MESSAGES.amountRequired,
    );
    expect(errorOf(createTransactionSchema, { ...TRANSFER, date: '2026-02-30' })).toBe(
      TRANSACTION_MESSAGES.dateInvalid,
    );
    expect(errorOf(createTransactionSchema, { ...TRANSFER, description: 'a'.repeat(81) })).toBe(
      TRANSACTION_MESSAGES.descriptionTooLong,
    );
  });

  it('aceita a nota na edição e ainda recusa a mesma conta', () => {
    expect(updateTransactionSchema.parse({ ...TRANSFER, note: ' Reserva ' })).toMatchObject({
      type: 'TRANSFER',
      note: 'Reserva',
    });
    expect(errorOf(updateTransactionSchema, { ...TRANSFER, toAccountId: ACCOUNT_ID })).toBe(
      TRANSACTION_MESSAGES.sameAccount,
    );
  });
});

describe('periodSchema', () => {
  it('aceita um intervalo de dias, inclusive de um dia só', () => {
    expect(periodSchema.parse({ from: '2026-12-01', to: '2026-12-31' })).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
    expect(periodSchema.parse({ from: '2026-12-06', to: '2026-12-06' }).to).toBe('2026-12-06');
  });

  it.each([
    ['sem from', { to: '2026-12-31' }],
    ['sem to', { from: '2026-12-01' }],
    ['dia inexistente', { from: '2026-02-30', to: '2026-03-31' }],
    ['fora do formato', { from: '01/12/2026', to: '2026-12-31' }],
    ['invertido', { from: '2026-12-31', to: '2026-12-01' }],
    ['repetido na query', { from: ['2026-12-01', '2026-12-02'], to: '2026-12-31' }],
  ])('recusa período %s', (_, input) => {
    expect(errorOf(periodSchema, input)).toBe(TRANSACTION_MESSAGES.periodInvalid);
  });
});

describe('listTransactionsSchema', () => {
  const PERIOD = { from: '2026-12-01', to: '2026-12-31' };

  it('converte o offset e usa 0 quando ausente', () => {
    expect(listTransactionsSchema.parse({ ...PERIOD, offset: '50' })).toEqual({
      ...PERIOD,
      offset: 50,
    });
    expect(listTransactionsSchema.parse(PERIOD).offset).toBe(0);
  });

  it('recusa offset inválido e período invertido', () => {
    expect(errorOf(listTransactionsSchema, { ...PERIOD, offset: '-1' })).toBe(
      PAGINATION_MESSAGES.offsetInvalid,
    );
    expect(errorOf(listTransactionsSchema, { from: PERIOD.to, to: PERIOD.from })).toBe(
      TRANSACTION_MESSAGES.periodInvalid,
    );
  });
});

describe('statementFiltersSchema', () => {
  const PERIOD = { from: '2026-12-01', to: '2026-12-31' };
  const OTHER_ID = '0192f2c0-0000-7000-8000-000000000003';

  it('sem filtros, devolve só o período', () => {
    expect(statementFiltersSchema.parse(PERIOD)).toEqual(PERIOD);
  });

  it('lê as listas separadas por vírgula, sem repetidos nem vazios', () => {
    expect(
      statementFiltersSchema.parse({
        ...PERIOD,
        accounts: `${ACCOUNT_ID}, ${OTHER_ID},${ACCOUNT_ID},`,
        categories: CATEGORY_ID,
        types: 'EXPENSE,TRANSFER',
      }),
    ).toEqual({
      ...PERIOD,
      accounts: [ACCOUNT_ID, OTHER_ID],
      categories: [CATEGORY_ID],
      types: ['EXPENSE', 'TRANSFER'],
    });
  });

  it('trata lista e busca vazias como ausentes', () => {
    expect(statementFiltersSchema.parse({ ...PERIOD, accounts: '', q: '   ' })).toEqual(PERIOD);
  });

  it('converte a faixa de valor, aceitando só um dos limites e limites iguais', () => {
    expect(statementFiltersSchema.parse({ ...PERIOD, min: '5000', max: '20000' })).toMatchObject({
      min: 5000,
      max: 20000,
    });
    expect(statementFiltersSchema.parse({ ...PERIOD, max: '0' }).max).toBe(0);
    expect(statementFiltersSchema.parse({ ...PERIOD, min: '100', max: '100' }).min).toBe(100);
  });

  it('apara a busca', () => {
    expect(statementFiltersSchema.parse({ ...PERIOD, q: '  café ' }).q).toBe('café');
  });

  it.each([
    ['conta malformada', { accounts: 'abc' }],
    ['categoria malformada', { categories: `${CATEGORY_ID},x` }],
    ['tipo desconhecido', { types: 'EXPENSE,LOAN' }],
    ['lista repetida na query', { accounts: [ACCOUNT_ID, OTHER_ID] }],
    ['valor negativo', { min: '-1' }],
    ['valor com centavo quebrado', { max: '10.5' }],
    ['valor que não é número', { min: 'abc' }],
    ['busca longa demais', { q: 'a'.repeat(81) }],
  ])('recusa %s', (_, input) => {
    expect(errorOf(statementFiltersSchema, { ...PERIOD, ...input })).toBe(
      TRANSACTION_MESSAGES.filtersInvalid,
    );
  });

  it('recusa mínimo maior que o máximo', () => {
    expect(errorOf(statementFiltersSchema, { ...PERIOD, min: '200', max: '100' })).toBe(
      TRANSACTION_MESSAGES.amountRangeInvalid,
    );
  });

  it('a lista soma os mesmos filtros ao offset', () => {
    expect(listTransactionsSchema.parse({ ...PERIOD, offset: '50', types: 'INCOME' })).toEqual({
      ...PERIOD,
      offset: 50,
      types: ['INCOME'],
    });
  });
});

describe('tags no corpo', () => {
  it('normaliza os nomes e tira os repetidos pela chave, mantendo a primeira grafia', () => {
    const parsed = createTransactionSchema.parse({
      ...VALID,
      tags: ['#Viagem Recife', 'viágem-recife', 'namorada'],
    });
    expect(parsed.tags).toEqual(['Viagem-Recife', 'namorada']);
  });

  it('recusa nome inválido e mais de 10 tags', () => {
    expect(errorOf(createTransactionSchema, { ...VALID, tags: ['a!'] })).toBe(
      TAG_MESSAGES.nameInvalid,
    );
    expect(errorOf(createTransactionSchema, { ...VALID, tags: 'viagem' })).toBe(
      TAG_MESSAGES.nameInvalid,
    );
    const eleven = Array.from({ length: 11 }, (_, index) => `t${index}`);
    expect(errorOf(createTransactionSchema, { ...VALID, tags: eleven })).toBe(TAG_MESSAGES.tooMany);
  });
});

describe('updateTransactionSchema', () => {
  it('aceita os campos da criação com a nota sem espaços nas pontas', () => {
    expect(updateTransactionSchema.parse({ ...VALID, note: '  Com a galera  ' })).toEqual({
      ...VALID,
      note: 'Com a galera',
      tags: [],
    });
  });

  it('trata nota ausente, nula, vazia ou só com espaços como sem nota', () => {
    expect(updateTransactionSchema.parse(VALID).note).toBeNull();
    expect(updateTransactionSchema.parse({ ...VALID, note: null }).note).toBeNull();
    expect(updateTransactionSchema.parse({ ...VALID, note: '' }).note).toBeNull();
    expect(updateTransactionSchema.parse({ ...VALID, note: '   ' }).note).toBeNull();
  });

  it('recusa nota com mais de 500 caracteres ou que não é texto', () => {
    expect(updateTransactionSchema.parse({ ...VALID, note: 'a'.repeat(500) }).note).toHaveLength(
      500,
    );
    expect(errorOf(updateTransactionSchema, { ...VALID, note: 'a'.repeat(501) })).toBe(
      TRANSACTION_MESSAGES.noteTooLong,
    );
    expect(errorOf(updateTransactionSchema, { ...VALID, note: 12 })).toBe(
      TRANSACTION_MESSAGES.noteTooLong,
    );
  });

  it('valida os outros campos como a criação', () => {
    expect(errorOf(updateTransactionSchema, { ...VALID, amount: 0 })).toBe(
      TRANSACTION_MESSAGES.amountRequired,
    );
    expect(errorOf(updateTransactionSchema, { ...VALID, type: undefined })).toBe(
      TRANSACTION_MESSAGES.typeRequired,
    );
  });
});

describe('transactionParamsSchema', () => {
  it('aceita uuid e recusa id malformado como não encontrado', () => {
    expect(transactionParamsSchema.parse({ id: ACCOUNT_ID })).toEqual({ id: ACCOUNT_ID });
    expect(errorOf(transactionParamsSchema, { id: 'abc' })).toBe(
      TRANSACTION_MESSAGES.transactionNotFound,
    );
  });
});
