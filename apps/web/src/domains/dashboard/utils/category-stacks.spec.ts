import type { MonthKey } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { buildCategoryStacks, OTHERS_SERIES_ID } from '@/domains/dashboard/utils/category-stacks';

const category = (id: string, name = id) => ({ id, name, color: '#000000' });
const expense = (month: MonthKey, categoryId: string, amount: number) => ({
  month,
  categoryId,
  amount,
});

describe('despesas empilhadas por categoria', () => {
  it('com até 5 categorias, todas têm cor própria e não há "Outras"', () => {
    const { series, stacks } = buildCategoryStacks(['2026-10', '2026-11'], {
      categories: [category('a'), category('b')],
      expenses: [
        expense('2026-11', 'a', 100),
        expense('2026-11', 'b', 300),
        expense('2026-10', 'a', 50),
      ],
    });

    expect(series.map((item) => item.id)).toEqual(['b', 'a']);
    expect(stacks).toEqual([
      { month: '2026-10', total: 50, segments: [{ seriesId: 'a', amount: 50 }] },
      {
        month: '2026-11',
        total: 400,
        segments: [
          { seriesId: 'b', amount: 300 },
          { seriesId: 'a', amount: 100 },
        ],
      },
    ]);
  });

  it('com mais de 5, as 5 maiores ficam e o resto soma em "Outras"', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const { series, stacks } = buildCategoryStacks(['2026-11'], {
      categories: ids.map((id) => category(id)),
      expenses: ids.map((id, index) => expense('2026-11', id, (ids.length - index) * 100)),
    });

    expect(series.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd', 'e', OTHERS_SERIES_ID]);
    expect(series.at(-1)).toEqual({ id: OTHERS_SERIES_ID, name: 'Outras', color: null });
    expect(stacks[0]!.segments.at(-1)).toEqual({ seriesId: OTHERS_SERIES_ID, amount: 300 });
    expect(stacks[0]!.total).toBe(2800);
  });

  it('o ranking considera só os meses visíveis', () => {
    const { series } = buildCategoryStacks(['2026-11'], {
      categories: [category('a'), category('b')],
      expenses: [expense('2026-01', 'a', 99999), expense('2026-11', 'b', 10)],
    });

    expect(series.map((item) => item.id)).toEqual(['b']);
  });

  it('mês sem despesa tem total zero e nenhum segmento', () => {
    const { stacks } = buildCategoryStacks(['2026-11'], { categories: [], expenses: [] });

    expect(stacks).toEqual([{ month: '2026-11', total: 0, segments: [] }]);
  });
});
