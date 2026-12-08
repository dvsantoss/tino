import { describe, expect, it } from 'vitest';

import type { CategoryHistory } from '@/domains/transactions/services/transactions';
import {
  historyAverage,
  historyBars,
  historyComparison,
} from '@/domains/transactions/utils/category-history';

const MONTHS = ['2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'];

function history(totals: number[]): CategoryHistory {
  return {
    name: 'Lazer',
    color: '#D9779C',
    months: MONTHS.map((month, index) => ({ month, total: totals[index] ?? 0 })),
  };
}

describe('historyBars', () => {
  it('mede cada mês pelo maior e destaca o mês da transação', () => {
    const bars = historyBars(history([34000, 29500, 41000, 32000, 33500, 20500]));

    expect(bars.map(({ label }) => label)).toEqual(['jun', 'jul', 'ago', 'set', 'out', 'nov']);
    expect(bars[2]).toMatchObject({ height: 100, highlighted: false });
    expect(bars[5]).toMatchObject({ total: 20500, height: 50, highlighted: true });
  });

  it('deixa todas as barras sem altura quando não há lançamento', () => {
    expect(historyBars(history([])).every(({ height }) => height === 0)).toBe(true);
  });
});

describe('historyAverage', () => {
  it('é a média dos meses anteriores, na escala do maior mês', () => {
    // (34000 + 30000 + 38000 + 34000 + 34000) / 5 = 34000; o maior é 41140
    const average = historyAverage(history([34000, 30000, 38000, 34000, 34000, 41140]));

    expect(average?.total).toBe(34000);
    expect(average?.height).toBeCloseTo((34000 / 41140) * 100);
  });

  it('conta mês sem lançamento como zero', () => {
    expect(historyAverage(history([0, 0, 0, 0, 10000, 5000]))).toEqual({
      total: 2000,
      height: 20,
    });
  });

  it('arredonda para centavo inteiro', () => {
    expect(historyAverage(history([1, 0, 0, 0, 1, 10]))?.total).toBe(0);
  });

  it('não existe quando os meses anteriores estão vazios', () => {
    expect(historyAverage(history([0, 0, 0, 0, 0, 41140]))).toBeNull();
  });
});

describe('historyComparison', () => {
  it('diz quanto o mês em curso está acima da média dos anteriores', () => {
    // Média dos 5 anteriores = R$ 340,00
    const result = historyComparison(
      history([34000, 30000, 38000, 34000, 34000, 41140]),
      '2026-11-21',
    );
    expect(result).toBe('Novembro já está 21% acima da média de Lazer.');
  });

  it('usa "ficou" para um mês que já fechou e diz quando está abaixo', () => {
    const result = historyComparison(
      history([40000, 40000, 40000, 40000, 40000, 30000]),
      '2026-12-08',
    );
    expect(result).toBe('Novembro ficou 25% abaixo da média de Lazer.');
  });

  it('chama de "na média" a diferença menor que 5%', () => {
    const result = historyComparison(
      history([40000, 40000, 40000, 40000, 40000, 41900]),
      '2026-11-30',
    );
    expect(result).toBe('Novembro já está na média de Lazer.');
  });

  it('conta os meses vazios na média', () => {
    // 500,00 em 5 meses = média de R$ 100,00
    const result = historyComparison(history([0, 0, 0, 0, 50000, 10000]), '2026-11-30');
    expect(result).toBe('Novembro já está na média de Lazer.');
  });

  it('não compara sem lançamentos nos meses anteriores', () => {
    expect(historyComparison(history([0, 0, 0, 0, 0, 38000]), '2026-11-21')).toBeNull();
  });
});
