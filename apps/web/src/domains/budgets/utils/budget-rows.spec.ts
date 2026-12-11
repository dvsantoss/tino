import { CATEGORY_COLORS } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { buildBudgetRows } from '@/domains/budgets/utils/budget-rows';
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
});
