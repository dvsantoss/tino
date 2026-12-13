import { describe, expect, it } from 'vitest';

import { compareWithPrevious } from '@/domains/dashboard/utils/month-comparison';

describe('compareWithPrevious', () => {
  it('receita que subiu é positiva', () => {
    expect(compareWithPrevious(685000, 580000, 'income')).toEqual({
      kind: 'change',
      direction: 'up',
      percent: expect.closeTo(0.181, 3) as unknown,
      tone: 'positive',
    });
  });

  it('despesa que caiu é positiva', () => {
    expect(compareWithPrevious(431240, 454890, 'expense')).toMatchObject({
      direction: 'down',
      percent: expect.closeTo(0.052, 3) as unknown,
      tone: 'positive',
    });
  });

  it('receita que caiu e despesa que subiu são alerta', () => {
    expect(compareWithPrevious(500, 1000, 'income')).toMatchObject({ tone: 'alert' });
    expect(compareWithPrevious(1500, 1000, 'expense')).toMatchObject({ tone: 'alert' });
  });

  it('igual é neutro', () => {
    expect(compareWithPrevious(1000, 1000, 'expense')).toMatchObject({
      direction: 'flat',
      percent: 0,
      tone: 'neutral',
    });
  });

  it('sem valor no mês anterior não há percentual', () => {
    expect(compareWithPrevious(1000, 0, 'income')).toEqual({ kind: 'no-previous' });
  });
});
