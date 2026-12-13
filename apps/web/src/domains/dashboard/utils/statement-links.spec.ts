import { describe, expect, it } from 'vitest';

import {
  categoryStatementHref,
  expensesStatementHref,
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
