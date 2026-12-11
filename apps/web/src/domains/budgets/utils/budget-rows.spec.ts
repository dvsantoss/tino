import { CATEGORY_COLORS } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import type { BudgetProgress, CategoryProgress } from '@/domains/budgets/services/budgets';
import { budgetLevel, buildBudgetRows } from '@/domains/budgets/utils/budget-rows';
import { category } from '@/shared/testing/fixtures';

const food = category({ id: 'food', name: 'Alimentação' });
const home = category({ id: 'home', name: 'Moradia', color: CATEGORY_COLORS.housing });
const health = category({ id: 'health', name: 'Saúde' });
const leisure = category({ id: 'leisure', name: 'Lazer' });
const market = category({ id: 'market', name: 'Mercado', parentId: 'food' });
const delivery = category({ id: 'delivery', name: 'Delivery', parentId: 'food' });
const salary = category({ id: 'salary', name: 'Salário', type: 'INCOME' });
const all = [food, home, health, leisure, market, delivery, salary];

describe('buildBudgetRows', () => {
  it('lista só despesas de 1º nível, com as subcategorias como subtítulo', () => {
    const { rows } = buildBudgetRows(all, []);

    expect(rows.map((row) => row.category.id)).toEqual(['food', 'leisure', 'home', 'health']);
    expect(rows[0]!.subtitle).toBe('Delivery, Mercado');
    expect(rows[1]!.subtitle).toBe('');
  });

  it('põe as orçadas pelo maior valor e as sem orçamento no fim, por nome', () => {
    const { rows, total } = buildBudgetRows(all, [
      { categoryId: 'food', amount: 90000 },
      { categoryId: 'home', amount: 170000 },
      { categoryId: 'health', amount: 90000 },
    ]);

    expect(rows.map((row) => [row.category.id, row.amount])).toEqual([
      ['home', 170000],
      ['food', 90000],
      ['health', 90000],
      ['leisure', null],
    ]);
    expect(total).toBe(350000);
  });

  it('ignora orçamento de categoria que não está na lista', () => {
    expect(buildBudgetRows([food], [{ categoryId: 'gone', amount: 1 }]).total).toBe(0);
  });

  it('sem o acompanhamento, zera gasto e comprometido', () => {
    const { rows } = buildBudgetRows([food], [{ categoryId: 'food', amount: 90000 }]);

    expect(rows[0]).toMatchObject({
      spent: 0,
      committed: 0,
      remaining: 90000,
      percent: 0,
      level: 'ok',
      history: [],
    });
  });

  it('desconta gasto e comprometido do restante; percentual e nível só pelo gasto', () => {
    const progress = progressOf([
      { categoryId: 'home', spent: 165000, committed: 9990 },
      { categoryId: 'food', spent: 102040, committed: 0 },
    ]);
    const { rows } = buildBudgetRows(
      all,
      [
        { categoryId: 'home', amount: 170000 },
        { categoryId: 'food', amount: 90000 },
      ],
      progress,
    );
    const home = rows.find((row) => row.category.id === 'home')!;
    const food = rows.find((row) => row.category.id === 'food')!;

    expect(home).toMatchObject({ spent: 165000, committed: 9990, remaining: -4990 });
    expect(home.percent).toBeCloseTo(0.9706, 4);
    expect(home.level).toBe('caution');
    expect(food).toMatchObject({ remaining: -12040, level: 'alert' });
  });

  it('deixa restante, percentual e nível nulos na categoria sem orçamento, com o gasto', () => {
    const { rows } = buildBudgetRows(
      [leisure],
      [],
      progressOf([{ categoryId: 'leisure', spent: 26000, committed: 80000 }]),
    );

    expect(rows[0]).toMatchObject({
      amount: null,
      spent: 26000,
      committed: 80000,
      remaining: null,
      percent: null,
      level: null,
    });
  });
});

describe('budgetLevel', () => {
  it.each([
    [0.899, 'ok'],
    [0.9, 'caution'],
    [1, 'caution'],
    [1.001, 'alert'],
  ] as const)('%s é %s', (percent, level) => {
    expect(budgetLevel(percent)).toBe(level);
  });
});

function progressOf(
  categories: Pick<CategoryProgress, 'categoryId' | 'spent' | 'committed'>[],
): BudgetProgress {
  return {
    month: '2026-11',
    today: '2026-11-22',
    categories: categories.map((item) => ({ ...item, history: [] })),
    daily: [],
    commitments: [],
    nextMonthCommitted: 0,
  };
}
