import { CATEGORY_COLORS } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import type { TransactionListItem } from '@/domains/transactions/services/transactions';
import {
  accountDisplay,
  amountDisplay,
  amountPrefix,
  categoryDisplay,
  countLabel,
  dayTotalDisplay,
  tagsDisplay,
} from '@/domains/transactions/utils/transaction-display';

const NBSP = ' ';

const EXPENSE: TransactionListItem = {
  id: 'expense',
  type: 'EXPENSE',
  amount: -6860,
  date: '2026-11-22',
  description: 'Supermercado',
  note: null,
  category: { label: 'Alimentação', color: CATEGORY_COLORS.food },
  account: { id: 'checking', name: 'Conta corrente' },
  toAccount: null,
  tags: [],
};
const INCOME: TransactionListItem = { ...EXPENSE, type: 'INCOME', amount: 105000 };
const TRANSFER: TransactionListItem = {
  ...EXPENSE,
  type: 'TRANSFER',
  amount: 150000,
  category: null,
  toAccount: { id: 'reserve', name: 'Reserva' },
};

describe('amountDisplay', () => {
  it('receita em verde com "+", despesa em tinta com "−", transferência em cinza com "⇄"', () => {
    expect(amountDisplay(INCOME)).toEqual({ text: `+R$${NBSP}1.050,00`, tone: 'positive' });
    expect(amountDisplay(EXPENSE)).toEqual({ text: `−R$${NBSP}68,60`, tone: 'neutral' });
    expect(amountDisplay(TRANSFER)).toEqual({ text: `⇄ R$${NBSP}1.500,00`, tone: 'muted' });
  });
});

describe('amountPrefix', () => {
  it('despesa "−R$", receita "+R$" e transferência só "R$"', () => {
    expect(amountPrefix('EXPENSE')).toBe('−R$');
    expect(amountPrefix('INCOME')).toBe('+R$');
    expect(amountPrefix('TRANSFER')).toBe('R$');
  });
});

describe('categoryDisplay', () => {
  it('usa a categoria da linha e, na transferência, "Transferência" em cor neutra', () => {
    expect(categoryDisplay(EXPENSE)).toEqual({
      label: 'Alimentação',
      color: CATEGORY_COLORS.food,
    });
    expect(categoryDisplay(TRANSFER)).toEqual({
      label: 'Transferência',
      color: CATEGORY_COLORS.other,
    });
  });
});

describe('accountDisplay', () => {
  it('mostra a conta e, na transferência, "Origem → Destino"', () => {
    expect(accountDisplay(EXPENSE)).toBe('Conta corrente');
    expect(accountDisplay(TRANSFER)).toBe('Conta corrente → Reserva');
  });
});

describe('dayTotalDisplay', () => {
  it('mostra o total com sinal e "—" no dia sem receita nem despesa', () => {
    expect(dayTotalDisplay(-50340)).toBe(`−R$${NBSP}503,40`);
    expect(dayTotalDisplay(105000)).toBe(`+R$${NBSP}1.050,00`);
    expect(dayTotalDisplay(null)).toBe('—');
  });
});

describe('countLabel', () => {
  it('usa o singular só para 1', () => {
    expect(countLabel(1, 'lançamento', 'lançamentos')).toBe('1 lançamento');
    expect(countLabel(0, 'lançamento', 'lançamentos')).toBe('0 lançamentos');
    expect(countLabel(44, 'lançamento', 'lançamentos')).toBe('44 lançamentos');
  });
});

describe('tagsDisplay', () => {
  const tag = (name: string) => ({ id: name, name });

  it('mostra até 3 tags com # e conta o resto', () => {
    expect(tagsDisplay({ tags: [] })).toBe('');
    expect(tagsDisplay({ tags: [tag('namorada'), tag('viagem')] })).toBe('#namorada #viagem');
    expect(tagsDisplay({ tags: ['a', 'b', 'c', 'd', 'e'].map(tag) })).toBe('#a #b #c +2');
  });
});
