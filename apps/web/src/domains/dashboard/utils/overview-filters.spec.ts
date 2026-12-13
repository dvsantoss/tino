import { describe, expect, it } from 'vitest';

import {
  parseOverviewFilters,
  serializeOverviewFilters,
} from '@/domains/dashboard/utils/overview-filters';

const ID_A = '0193b3c4-0000-7000-8000-000000000001';
const ID_B = '0193b3c4-0000-7000-8000-000000000002';
const params = (query: string) => new URLSearchParams(query);

describe('filtros da visão geral na URL', () => {
  it('sem nada, é o mês atual e todas as contas', () => {
    expect(parseOverviewFilters(params(''), '2026-11')).toEqual({
      month: '2026-11',
      accountIds: [],
    });
  });

  it('lê o mês e as contas', () => {
    expect(parseOverviewFilters(params(`mes=2026-10&conta=${ID_A},${ID_B}`), '2026-11')).toEqual({
      month: '2026-10',
      accountIds: [ID_A, ID_B],
    });
  });

  it('descarta mês inválido, id malformado e repetido', () => {
    expect(
      parseOverviewFilters(params(`mes=2026-13&conta=abc,${ID_A},${ID_A}`), '2026-11'),
    ).toEqual({ month: '2026-11', accountIds: [ID_A] });
  });

  it('só escreve o que não é padrão', () => {
    expect(serializeOverviewFilters({ month: '2026-11', accountIds: [] }, '2026-11')).toBe('');
    expect(serializeOverviewFilters({ month: '2026-10', accountIds: [ID_A] }, '2026-11')).toBe(
      `mes=2026-10&conta=${ID_A}`,
    );
  });
});

describe('tipo de gráfico na URL', () => {
  it('escreve o tipo depois do mês e das contas, sem o padrão', () => {
    expect(
      serializeOverviewFilters({ month: '2026-10', accountIds: [ID_A] }, '2026-11', 'balance'),
    ).toBe(`mes=2026-10&conta=${ID_A}&grafico=saldo`);
    expect(
      serializeOverviewFilters({ month: '2026-11', accountIds: [] }, '2026-11', 'income-expense'),
    ).toBe('');
  });
});
