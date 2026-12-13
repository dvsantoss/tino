import { describe, expect, it } from 'vitest';

import {
  categoryStatementHref,
  dayStatementHref,
  expensesStatementHref,
  flowStatementHref,
  monthStatementHref,
  transactionDetailHref,
} from '@/domains/dashboard/utils/statement-links';
import { parseStatementFilters } from '@/domains/transactions/utils/statement-filters';

const CURRENT = { start: '2026-12-01', end: '2026-12-31' };
const CATEGORY = '0197a0b2-0000-7000-8000-000000000001';
const ACCOUNT = '0197a0b2-0000-7000-8000-000000000002';

function parse(href: string) {
  const [path, query = ''] = href.split('?');
  return { path, filters: parseStatementFilters(new URLSearchParams(query), CURRENT) };
}

describe('categoryStatementHref', () => {
  it('leva o mês passado, as contas e a categoria', () => {
    const href = categoryStatementHref(
      { month: '2026-11', accountIds: [ACCOUNT], categoryId: CATEGORY },
      CURRENT,
    );

    expect(href).toBe(
      `/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}&categoria=${CATEGORY}`,
    );
    expect(parse(href)).toMatchObject({
      path: '/transacoes',
      filters: {
        period: { start: '2026-11-01', end: '2026-11-30' },
        accountIds: [ACCOUNT],
        categoryIds: [CATEGORY],
        types: [],
      },
    });
  });

  it('no mês atual e com todas as contas, a URL fica só com a categoria', () => {
    expect(
      categoryStatementHref({ month: '2026-12', accountIds: [], categoryId: CATEGORY }, CURRENT),
    ).toBe(`/transacoes?categoria=${CATEGORY}`);
  });
});

describe('expensesStatementHref', () => {
  it('leva o mês e as contas, só com despesas', () => {
    const href = expensesStatementHref({ month: '2026-11', accountIds: [ACCOUNT] }, CURRENT);

    expect(href).toBe(`/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}&tipo=despesa`);
    expect(parse(href).filters).toMatchObject({ types: ['EXPENSE'], categoryIds: [] });
  });

  it('no mês atual, sem período na URL', () => {
    expect(expensesStatementHref({ month: '2026-12', accountIds: [] }, CURRENT)).toBe(
      '/transacoes?tipo=despesa',
    );
  });
});

describe('dayStatementHref', () => {
  it('leva o dia, as contas e só despesas', () => {
    const href = dayStatementHref({ date: '2026-11-05', accountIds: [ACCOUNT] }, CURRENT);

    expect(href).toBe(`/transacoes?de=2026-11-05&ate=2026-11-05&conta=${ACCOUNT}&tipo=despesa`);
    expect(parse(href).filters).toMatchObject({
      period: { start: '2026-11-05', end: '2026-11-05' },
      accountIds: [ACCOUNT],
      types: ['EXPENSE'],
      categoryIds: [],
    });
  });

  it('um dia do mês atual também leva o período, que não é o mês inteiro', () => {
    expect(dayStatementHref({ date: '2026-12-13', accountIds: [] }, CURRENT)).toBe(
      '/transacoes?de=2026-12-13&ate=2026-12-13&tipo=despesa',
    );
  });
});

describe('flowStatementHref', () => {
  const OTHER = '0197a0b2-0000-7000-8000-000000000003';
  const scope = { month: '2026-11', accountIds: [ACCOUNT] };

  it('categoria ou grupo filtra pelas categorias, com o mês e as contas', () => {
    const { path, filters } = parse(
      flowStatementHref(scope, { kind: 'group', categoryIds: [CATEGORY, OTHER] }, CURRENT),
    );

    expect(path).toBe('/transacoes');
    expect(filters).toMatchObject({
      period: { start: '2026-11-01', end: '2026-11-30' },
      accountIds: [ACCOUNT],
      categoryIds: [CATEGORY, OTHER],
      types: [],
    });
  });

  it('"Entradas" abre só as receitas', () => {
    expect(parse(flowStatementHref(scope, null, CURRENT)).filters).toMatchObject({
      categoryIds: [],
      types: ['INCOME'],
    });
  });

  it('"Sobrou" e "Do saldo" abrem receitas e despesas', () => {
    for (const kind of ['leftover', 'from-balance'] as const) {
      expect(
        parse(flowStatementHref(scope, { kind, categoryIds: [] }, CURRENT)).filters,
      ).toMatchObject({ categoryIds: [], types: ['EXPENSE', 'INCOME'] });
    }
  });
});

describe('monthStatementHref', () => {
  it('leva o mês e as contas da visão geral, sem outro filtro', () => {
    const href = monthStatementHref({ month: '2026-11', accountIds: [ACCOUNT] }, CURRENT);

    expect(href).toBe(`/transacoes?de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}`);
  });

  it('no mês atual e sem contas, é o extrato limpo', () => {
    expect(monthStatementHref({ month: '2026-12', accountIds: [] }, CURRENT)).toBe('/transacoes');
  });
});

describe('transactionDetailHref', () => {
  it('leva o extrato do mês com o detalhe aberto', () => {
    const href = transactionDetailHref(
      { month: '2026-11', accountIds: [], transactionId: CATEGORY },
      CURRENT,
    );

    expect(href).toBe(`/transacoes?de=2026-11-01&ate=2026-11-30&transacao=${CATEGORY}`);
  });

  it('no mês atual, só o detalhe', () => {
    const href = transactionDetailHref(
      { month: '2026-12', accountIds: [ACCOUNT], transactionId: CATEGORY },
      CURRENT,
    );

    expect(href).toBe(`/transacoes?conta=${ACCOUNT}&transacao=${CATEGORY}`);
  });
});
