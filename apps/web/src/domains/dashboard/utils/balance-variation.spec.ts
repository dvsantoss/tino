import { describe, expect, it } from 'vitest';

import { balanceVariation } from '@/domains/dashboard/utils/balance-variation';

const overview = (start: number, end: number, month = '2026-11') => ({
  month,
  balance: { start, end, endDate: '2026-11-22' },
});

describe('balanceVariation', () => {
  it('sobe desde o 1º do mês atual, com o percentual sobre o início', () => {
    const result = balanceVariation(overview(1589295, 1843055), 'current');

    expect(result).toEqual({
      direction: 'up',
      amount: 253760,
      percent: expect.closeTo(0.15967, 4) as unknown,
      suffix: 'desde 1º de novembro',
    });
  });

  it('cai com o valor sem sinal', () => {
    expect(balanceVariation(overview(100000, 80000), 'current')).toMatchObject({
      direction: 'down',
      amount: 20000,
      percent: -0.2,
    });
  });

  it('sem variação fica neutra', () => {
    expect(balanceVariation(overview(100000, 100000), 'current')).toMatchObject({
      direction: 'flat',
      amount: 0,
    });
  });

  it.each([0, -50000])('sem percentual com início %d', (start) => {
    expect(balanceVariation(overview(start, 10000), 'current')?.percent).toBeNull();
  });

  it('no mês passado diz "em outubro"', () => {
    expect(balanceVariation(overview(1, 2, '2026-10'), 'past')?.suffix).toBe('em outubro');
  });

  it('no mês futuro não há variação', () => {
    expect(balanceVariation(overview(1, 2, '2027-01'), 'future')).toBeNull();
  });
});
