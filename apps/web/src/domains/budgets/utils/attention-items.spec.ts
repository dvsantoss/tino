import { describe, expect, it } from 'vitest';

import type { Commitment } from '@/domains/budgets/services/budgets';
import { buildAttentionItems } from '@/domains/budgets/utils/attention-items';
import { budgetLevel, type BudgetRow } from '@/domains/budgets/utils/budget-rows';
import { category } from '@/shared/testing/fixtures';

const NBSP = '\u00a0';

function row(id: string, name: string, amount: number | null, spent: number, committed = 0) {
  const percent = amount === null ? null : spent / amount;
  return {
    category: category({ id, name }),
    subtitle: '',
    amount,
    spent,
    committed,
    remaining: amount === null ? null : amount - spent - committed,
    percent,
    level: percent === null ? null : budgetLevel(percent),
    history: [],
  } satisfies BudgetRow;
}

const commitment = (categoryId: string, date: string, amount: number, description = 'x') =>
  ({ id: `${categoryId}-${date}`, categoryId, date, amount, description }) satisfies Commitment;

const current = { phase: 'current' as const, month: '2026-11', daysLeft: 9 };
const texts = (items: { text: string }[]) => items.map((item) => item.text.replaceAll(NBSP, ' '));

describe('buildAttentionItems', () => {
  it('põe passou, vai passar, NN%, sem orçamento e próximo mês nessa ordem', () => {
    const rows = [
      row('home', 'Moradia', 170000, 165000, 9990),
      row('food', 'Alimentação', 90000, 102040),
      row('subs', 'Assinaturas', 20000, 18600),
      row('travel', 'Viagem', null, 0, 80000),
      row('health', 'Saúde', 40000, 10000),
    ];
    const items = buildAttentionItems(
      rows,
      {
        commitments: [
          commitment('travel', '2026-11-25', 80000),
          commitment('home', '2026-11-28', 9990, 'Internet'),
        ],
        nextMonthCommitted: 165000,
      },
      current,
    );

    expect(items.map(({ tag, tone }) => [tag, tone])).toEqual([
      ['PASSOU', 'alert'],
      ['VAI PASSAR', 'caution'],
      ['93%', 'caution'],
      ['SEM ORÇAMENTO', 'muted'],
      ['PRÓXIMO MÊS', 'muted'],
    ]);
    expect(texts(items)).toEqual([
      'Alimentação passou R$ 120,40 do orçamento, com 8 dias ainda pela frente.',
      'Moradia já usou 97%. Internet de R$ 99,90 vence dia 28 e vai estourar em R$ 49,90.',
      'Assinaturas em 93%.',
      'Viagem tem R$ 800,00 lançados para 25/11 e não tem orçamento.',
      'Dezembro já tem R$ 1.650,00 comprometidos.',
    ]);
  });

  it('com vários lançamentos, soma em vez de citar um', () => {
    const items = buildAttentionItems(
      [row('home', 'Moradia', 170000, 165000, 34990), row('travel', 'Viagem', null, 0, 90000)],
      {
        commitments: [
          commitment('home', '2026-11-25', 25000),
          commitment('travel', '2026-11-26', 50000),
          commitment('home', '2026-11-28', 9990),
          commitment('travel', '2026-11-29', 40000),
        ],
        nextMonthCommitted: 0,
      },
      current,
    );

    expect(texts(items)).toEqual([
      'Moradia já usou 97%. R$ 349,90 já lançados vão estourar em R$ 299,90.',
      'Viagem tem R$ 900,00 em 2 lançamentos até 29/11 e não tem orçamento.',
    ]);
  });

  it('sem gasto, não fala em 0%; com gasto abaixo de 1%, diz "menos de 1%"', () => {
    const commitments = [commitment('fun', '2026-11-05', 15000, 'Aula de Surf')];
    const empty = buildAttentionItems(
      [row('fun', 'Lazer', 10000, 0, 15000)],
      { commitments, nextMonthCommitted: 0 },
      current,
    );
    const tiny = buildAttentionItems(
      [row('fun', 'Lazer', 100000, 400, 150000)],
      {
        commitments: [...commitments, commitment('fun', '2026-11-06', 135000)],
        nextMonthCommitted: 0,
      },
      current,
    );

    expect(texts(empty)).toEqual([
      'Lazer ainda não teve gasto. Aula de Surf de R$ 150,00 vence dia 5 e vai estourar em R$ 50,00.',
    ]);
    expect(texts(tiny)).toEqual([
      'Lazer já usou menos de 1%. R$ 1.500,00 já lançados vão estourar em R$ 504,00.',
    ]);
  });

  it('ajusta os dias que faltam: um dia e o último dia', () => {
    const rows = [row('food', 'Alimentação', 90000, 100000)];
    const empty = { commitments: [], nextMonthCommitted: 0 };

    expect(texts(buildAttentionItems(rows, empty, { ...current, daysLeft: 2 }))).toEqual([
      'Alimentação passou R$ 100,00 do orçamento, com 1 dia ainda pela frente.',
    ]);
    expect(texts(buildAttentionItems(rows, empty, { ...current, daysLeft: 1 }))).toEqual([
      'Alimentação passou R$ 100,00 do orçamento, no último dia do mês.',
    ]);
  });

  it('no mês passado, sem dias pela frente nem próximo mês', () => {
    const items = buildAttentionItems(
      [row('food', 'Alimentação', 90000, 100000)],
      { commitments: [], nextMonthCommitted: 165000 },
      { phase: 'past', month: '2026-10', daysLeft: 0 },
    );

    expect(texts(items)).toEqual(['Alimentação passou R$ 100,00 do orçamento.']);
  });

  it('o próximo mês só aparece no mês atual e com valor', () => {
    const future = { phase: 'future' as const, month: '2026-12', daysLeft: 31 };

    expect(buildAttentionItems([], { commitments: [], nextMonthCommitted: 1 }, future)).toEqual([]);
    expect(buildAttentionItems([], { commitments: [], nextMonthCommitted: 0 }, current)).toEqual(
      [],
    );
  });

  it('não avisa abaixo de 90% nem categoria sem orçamento e sem lançamento futuro', () => {
    const items = buildAttentionItems(
      [row('health', 'Saúde', 40000, 35960), row('other', 'Outros', null, 26000)],
      { commitments: [], nextMonthCommitted: 0 },
      current,
    );

    expect(items).toEqual([]);
  });
});
