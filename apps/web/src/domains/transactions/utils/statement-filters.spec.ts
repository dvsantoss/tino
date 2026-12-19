import { monthPeriod } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  defaultFilters,
  hasActiveFilters,
  hasNarrowingFilters,
  isFullMonth,
  normalizeTypes,
  parseDetailId,
  parseStatementFilters,
  serializeStatementFilters,
  toStatementQuery,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';

const DECEMBER = monthPeriod('2026-12-07');
const ACCOUNT_A = '0192f2c0-0000-7000-8000-000000000001';
const ACCOUNT_B = '0192f2c0-0000-7000-8000-000000000002';
const CATEGORY = '0192f2c0-0000-7000-8000-000000000003';
const TAG = '0192f2c0-0000-7000-8000-000000000004';

function parse(query: string) {
  return parseStatementFilters(new URLSearchParams(query), DECEMBER);
}

const FULL: StatementFilters = {
  period: { start: '2026-11-01', end: '2026-11-15' },
  search: 'café',
  accountIds: [ACCOUNT_A, ACCOUNT_B],
  categoryIds: [CATEGORY],
  tagIds: [TAG],
  types: ['EXPENSE', 'TRANSFER'],
  minAmount: 5050,
  maxAmount: 20000,
  importBatchId: null,
};

const BATCH = '0192f2c0-0000-7000-8000-000000000005';

describe('parseStatementFilters', () => {
  it('sem parâmetros, é o mês atual sem filtros', () => {
    expect(parse('')).toEqual(defaultFilters(DECEMBER));
  });

  it('lê todos os filtros da URL', () => {
    expect(
      parse(
        `busca=caf%C3%A9&de=2026-11-01&ate=2026-11-15&conta=${ACCOUNT_A},${ACCOUNT_B}` +
          `&categoria=${CATEGORY}&tag=${TAG}&tipo=despesa,transferencia&min=50.50&max=200`,
      ),
    ).toEqual(FULL);
  });

  it('ignora cada parâmetro inválido sozinho e mantém o resto', () => {
    expect(
      parse(
        `busca=mercado&de=2026-02-30&ate=2026-03-10&conta=abc,${ACCOUNT_A}&tag=xyz&tipo=emprestimo,receita&min=abc&max=100`,
      ),
    ).toEqual({
      ...defaultFilters(DECEMBER),
      search: 'mercado',
      accountIds: [ACCOUNT_A],
      types: ['INCOME'],
      maxAmount: 10000,
    });
  });

  it('ignora período invertido e faixa de valor invertida', () => {
    const filters = parse('de=2026-11-30&ate=2026-11-01&min=200&max=100');
    expect(filters.period).toEqual(DECEMBER);
    expect([filters.minAmount, filters.maxAmount]).toEqual([null, null]);
  });

  it('os três tipos marcados viram nenhum filtro', () => {
    expect(parse('tipo=receita,despesa,transferencia').types).toEqual([]);
  });

  it('corta a busca no limite da API', () => {
    expect(parse(`busca=${'a'.repeat(100)}`).search).toHaveLength(80);
  });
});

describe('serializeStatementFilters', () => {
  it('deixa a URL limpa no padrão', () => {
    expect(serializeStatementFilters(defaultFilters(DECEMBER), DECEMBER)).toBe('');
  });

  it('vai e volta sem perder nada, com as listas legíveis', () => {
    const query = serializeStatementFilters(FULL, DECEMBER);

    expect(query).toBe(
      `busca=caf%C3%A9&de=2026-11-01&ate=2026-11-15&conta=${ACCOUNT_A},${ACCOUNT_B}` +
        `&categoria=${CATEGORY}&tag=${TAG}&tipo=despesa,transferencia&min=50.50&max=200`,
    );
    expect(parse(query)).toEqual(FULL);
  });

  it('codifica a busca, inclusive a vírgula', () => {
    const query = serializeStatementFilters(
      { ...defaultFilters(DECEMBER), search: 'R$ 66,60 & cia' },
      DECEMBER,
    );
    expect(parse(query).search).toBe('R$ 66,60 & cia');
  });
});

describe('lote de importação', () => {
  it('lê um uuid só e ignora o malformado', () => {
    expect(parse(`importacao=${BATCH}`).importBatchId).toBe(BATCH);
    expect(parse(`importacao=${BATCH},${BATCH}`).importBatchId).toBeNull();
    expect(parse('importacao=abc').importBatchId).toBeNull();
  });

  it('vai e volta na URL, estreita o extrato e vai para a API', () => {
    const filters = {
      ...defaultFilters(DECEMBER),
      period: { start: '2026-10-05', end: '2026-11-20' },
      importBatchId: BATCH,
    };
    const query = serializeStatementFilters(filters, DECEMBER);

    expect(query).toBe(`de=2026-10-05&ate=2026-11-20&importacao=${BATCH}`);
    expect(parse(query)).toEqual(filters);
    expect(hasNarrowingFilters(filters)).toBe(true);
    expect(toStatementQuery(filters).importBatch).toBe(BATCH);
  });
});

describe('transação aberta no detalhe', () => {
  it('vai para o fim da URL, ao lado dos filtros, e volta', () => {
    const query = serializeStatementFilters(
      { ...defaultFilters(DECEMBER), search: 'café' },
      DECEMBER,
      ACCOUNT_A,
    );

    expect(query).toBe(`busca=caf%C3%A9&transacao=${ACCOUNT_A}`);
    expect(parseDetailId(new URLSearchParams(query))).toBe(ACCOUNT_A);
    expect(parse(query).search).toBe('café');
  });

  it('fica sozinho na URL quando os filtros são o padrão', () => {
    expect(serializeStatementFilters(defaultFilters(DECEMBER), DECEMBER, ACCOUNT_A)).toBe(
      `transacao=${ACCOUNT_A}`,
    );
  });

  it('ignora id ausente ou malformado', () => {
    expect(parseDetailId(new URLSearchParams(''))).toBeNull();
    expect(parseDetailId(new URLSearchParams('transacao=abc'))).toBeNull();
    expect(parseDetailId(new URLSearchParams('transacao=1%27%20or%201'))).toBeNull();
  });
});

describe('estado dos filtros', () => {
  it('distingue o padrão, outro mês e um filtro que estreita', () => {
    const november = { ...defaultFilters(DECEMBER), period: monthPeriod('2026-11-10') };

    expect(hasActiveFilters(defaultFilters(DECEMBER), DECEMBER)).toBe(false);
    expect(hasActiveFilters(november, DECEMBER)).toBe(true);
    expect(hasNarrowingFilters(november)).toBe(false);
    expect(hasNarrowingFilters({ ...november, minAmount: 0 })).toBe(true);
    expect(hasNarrowingFilters({ ...november, tagIds: [TAG] })).toBe(true);
  });

  it('reconhece o mês inteiro', () => {
    expect(isFullMonth(monthPeriod('2026-02-10'))).toBe(true);
    expect(isFullMonth({ start: '2026-02-01', end: '2026-02-27' })).toBe(false);
  });

  it('ordena os tipos e descarta repetidos', () => {
    expect(normalizeTypes(['TRANSFER', 'EXPENSE', 'TRANSFER'])).toEqual(['EXPENSE', 'TRANSFER']);
  });
});

describe('toStatementQuery', () => {
  it('usa os nomes da API e omite o vazio', () => {
    expect(toStatementQuery(defaultFilters(DECEMBER))).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
    expect(toStatementQuery(FULL)).toEqual({
      from: '2026-11-01',
      to: '2026-11-15',
      q: 'café',
      accounts: `${ACCOUNT_A},${ACCOUNT_B}`,
      categories: CATEGORY,
      tags: TAG,
      types: 'EXPENSE,TRANSFER',
      min: 5050,
      max: 20000,
    });
  });
});
