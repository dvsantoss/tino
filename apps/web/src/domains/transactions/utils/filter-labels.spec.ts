import { monthPeriod } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  accountsChipLabel,
  tagsChipLabel,
  amountChipLabel,
  categoriesChipLabel,
  periodChipLabel,
  typesChipLabel,
} from '@/domains/transactions/utils/filter-labels';
import { account, category } from '@/shared/testing/fixtures';

const ACCOUNTS = [account({ id: 'a1', name: 'Nubank' }), account({ id: 'a2', name: 'Carteira' })];
const CATEGORIES = [
  category({ id: 'c1', name: 'Lazer' }),
  category({ id: 'c2', name: 'Shows', parentId: 'c1' }),
  category({ id: 'c3', name: 'Mercado' }),
];

describe('textos dos chips', () => {
  it('mostra o mês inteiro como na T15 e o intervalo com as datas', () => {
    expect(periodChipLabel(monthPeriod('2026-11-10'))).toBe('Novembro 2026');
    expect(periodChipLabel(monthPeriod('2026-11-10'), true)).toBe('Nov 2026');
    expect(periodChipLabel({ start: '2026-11-01', end: '2026-11-15' })).toBe('01/11 – 15/11/2026');
    expect(periodChipLabel({ start: '2026-11-05', end: '2026-11-05' })).toBe('05/11/2026');
  });

  it('nomeia uma conta e conta várias, ignorando id desconhecido', () => {
    expect(accountsChipLabel(['a1'], ACCOUNTS)).toBe('Conta: Nubank');
    expect(accountsChipLabel(['a1', 'a2', 'x'], ACCOUNTS)).toBe('Conta: 2 contas');
    expect(accountsChipLabel(['x'], ACCOUNTS)).toBeNull();
  });

  it('mostra a subcategoria com o pai', () => {
    expect(categoriesChipLabel(['c2'], CATEGORIES)).toBe('Categoria: Lazer › Shows');
    expect(categoriesChipLabel(['c1', 'c3'], CATEGORIES)).toBe('Categoria: 2 categorias');
    expect(categoriesChipLabel([], CATEGORIES)).toBeNull();
  });

  it('lista os tipos na ordem do modal', () => {
    expect(typesChipLabel(['TRANSFER', 'EXPENSE'])).toBe('Tipo: Despesa, Transferência');
    expect(typesChipLabel([])).toBeNull();
  });

  it('descreve a faixa de valor, com centavos só quando há', () => {
    expect(amountChipLabel(5000, 20000)).toBe('Valor: R$ 50 – R$ 200');
    expect(amountChipLabel(5050, null)).toBe('Valor: a partir de R$ 50,50');
    expect(amountChipLabel(null, 20000)).toBe('Valor: até R$ 200');
    expect(amountChipLabel(null, null)).toBeNull();
  });
});

describe('tagsChipLabel', () => {
  const TAGS = [
    { id: 't1', name: 'viagem' },
    { id: 't2', name: 'namorada' },
  ];

  it('mostra a tag com # ou a quantidade, só com as conhecidas', () => {
    expect(tagsChipLabel([], TAGS)).toBeNull();
    expect(tagsChipLabel(['x'], TAGS)).toBeNull();
    expect(tagsChipLabel(['t1', 'x'], TAGS)).toBe('Tag: #viagem');
    expect(tagsChipLabel(['t1', 't2'], TAGS)).toBe('Tag: 2 tags');
  });
});
